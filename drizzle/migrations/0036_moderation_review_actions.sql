REVOKE ALL ON public.moderation_owners,public.moderation_jobs,public.listing_review_states,public.listing_photo_hashes,public.seller_verifications FROM anon,authenticated;
ALTER TABLE public.listing_review_states ADD COLUMN checked_signature text;
CREATE OR REPLACE FUNCTION public.settle_moderation_job(_listing_id uuid,_worker text,_revision bigint,_reasons text[],_signature text,_success boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.moderation_jobs WHERE listing_id=_listing_id AND worker=_worker AND locked_until>now() AND revision=_revision) THEN
 UPDATE public.moderation_jobs SET worker=NULL,locked_until=NULL WHERE listing_id=_listing_id AND worker=_worker; RETURN; END IF;
 IF _success THEN
 INSERT INTO public.listing_review_states(listing_id,reasons,checked_at,checked_signature) VALUES(_listing_id,_reasons,now(),_signature) ON CONFLICT(listing_id) DO UPDATE SET reasons=CASE WHEN listing_review_states.cleared_signature=_signature THEN '{}'::text[] ELSE excluded.reasons END,checked_at=now(),checked_signature=_signature,cleared_at=CASE WHEN listing_review_states.cleared_signature=_signature THEN listing_review_states.cleared_at ELSE NULL END;
 END IF;
 UPDATE public.moderation_jobs SET processed_revision=CASE WHEN _success THEN _revision ELSE processed_revision END,worker=NULL,locked_until=CASE WHEN _success THEN NULL ELSE now()+interval '60 seconds' END WHERE listing_id=_listing_id AND worker=_worker;
END $$;
CREATE OR REPLACE FUNCTION public.admin_review_listings(_search text DEFAULT NULL,_status text DEFAULT NULL,_category text DEFAULT NULL,_province text DEFAULT NULL,_since timestamptz DEFAULT NULL,_sort text DEFAULT 'priority',_scope text DEFAULT 'review',_reason text DEFAULT NULL,_limit integer DEFAULT 20,_offset integer DEFAULT 0) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; BEGIN PERFORM public.require_moderator();
 WITH base AS (SELECT l.id,l.title,l.description,l.price,l.currency,l.status,l.category,l.province,l.city,l.created_at,l.view_count,l.favorites_count,l.rejection_reason,l.seller_id,p.display_name AS seller_name,p.is_banned AS seller_banned,
 coalesce(s.reasons,'{}'::text[]) AS flag_reasons,s.checked_at,s.cleared_at,s.removed_at,
 (SELECT count(DISTINCT r.reporter_id) FROM public.reports r WHERE r.listing_id=l.id AND r.status IN ('open','reviewing')) AS report_count,
 (SELECT li.url FROM public.listing_images li WHERE li.listing_id=l.id ORDER BY li.position,li.id LIMIT 1) AS image_url
 FROM public.listings l LEFT JOIN public.profiles p ON p.id=l.seller_id LEFT JOIN public.listing_review_states s ON s.listing_id=l.id
 WHERE (_status IS NULL OR l.status::text=_status) AND (_category IS NULL OR l.category=_category) AND (_province IS NULL OR l.province=_province) AND (_since IS NULL OR l.created_at>=_since) AND (_search IS NULL OR l.title ILIKE '%'||btrim(_search)||'%' OR l.description ILIKE '%'||btrim(_search)||'%')),
 matched AS (SELECT * FROM base WHERE (_scope='all' OR report_count>0 OR cardinality(flag_reasons)>0) AND (_reason IS NULL OR _reason=ANY(flag_reasons) OR (_reason='reports' AND report_count>0))),
 paged AS (SELECT * FROM matched ORDER BY CASE WHEN _sort='priority' THEN report_count+cardinality(flag_reasons) END DESC,CASE WHEN _sort='reported' THEN report_count END DESC,CASE WHEN _sort='reason' THEN array_to_string(flag_reasons,',') END,CASE WHEN _sort='oldest' THEN created_at END ASC,created_at DESC,id LIMIT least(greatest(_limit,1),100) OFFSET greatest(_offset,0))
 SELECT jsonb_build_object('rows',coalesce((SELECT jsonb_agg(to_jsonb(paged)) FROM paged),'[]'::jsonb),'total',(SELECT count(*) FROM matched)) INTO result; RETURN result; END $$;
CREATE OR REPLACE FUNCTION public.admin_listing_history(_listing_id uuid,_limit integer DEFAULT 30,_offset integer DEFAULT 0) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.require_moderator(); RETURN jsonb_build_object('rows',(SELECT coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) FROM (SELECT a.*,p.display_name AS admin_name FROM public.admin_audit_log a LEFT JOIN public.profiles p ON p.id=a.admin_id WHERE target_id=_listing_id AND target_type='listing' ORDER BY a.created_at DESC,a.id LIMIT least(greatest(_limit,1),100) OFFSET greatest(_offset,0)) t),'total',(SELECT count(*) FROM public.admin_audit_log WHERE target_id=_listing_id AND target_type='listing')); END $$;
CREATE OR REPLACE FUNCTION public.admin_review_action(_listing_id uuid,_action text,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=public.require_moderator(); l public.listings%ROWTYPE; s public.listing_review_states%ROWTYPE;
BEGIN
 IF length(btrim(coalesce(_reason,'')))<3 OR length(_reason)>1000 THEN RAISE EXCEPTION 'reason required'; END IF;
 SELECT * INTO l FROM public.listings WHERE id=_listing_id FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'listing not found' USING ERRCODE='P0002'; END IF;
 IF _action='warning' THEN
 INSERT INTO public.notifications(user_id,type,title,body,link,listing_id) VALUES(l.seller_id,'admin_warning',left(l.title,120),btrim(_reason),'/listing/'||l.id,l.id);
 ELSIF _action='clear' THEN
 SELECT * INTO s FROM public.listing_review_states WHERE listing_id=l.id FOR UPDATE;
 IF NOT FOUND OR s.checked_signature IS NULL OR EXISTS(SELECT 1 FROM public.moderation_jobs WHERE listing_id=l.id AND revision>processed_revision) THEN RAISE EXCEPTION 'Review is still processing'; END IF;
 UPDATE public.listing_review_states SET reasons='{}',cleared_at=now(),cleared_by=uid,cleared_signature=checked_signature,review_note=btrim(_reason) WHERE listing_id=l.id;
 ELSIF _action IN ('remove','suspend','restore','reject') THEN
 IF _action='restore' AND l.status::text NOT IN ('rejected','suspended','expired') THEN RAISE EXCEPTION 'Invalid restoration'; END IF;
 PERFORM public.admin_set_listing_status(l.id,CASE _action WHEN 'restore' THEN 'active' WHEN 'suspend' THEN 'suspended' ELSE 'rejected' END,_reason);
 INSERT INTO public.listing_review_states(listing_id,removed_at,review_note) VALUES(l.id,CASE WHEN _action='remove' THEN now() END,btrim(_reason)) ON CONFLICT(listing_id) DO UPDATE SET removed_at=CASE WHEN _action='remove' THEN now() WHEN _action='restore' THEN NULL ELSE listing_review_states.removed_at END,review_note=btrim(_reason);
 ELSE RAISE EXCEPTION 'Invalid action'; END IF;
 PERFORM public.log_admin_action(uid,'review_'||_action,'listing',l.id,_reason);
END $$;
CREATE OR REPLACE FUNCTION public.audit_staff_listing_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF auth.uid() IS NOT NULL AND public.is_moderator(auth.uid()) AND NEW.status IS DISTINCT FROM OLD.status THEN
 IF length(btrim(coalesce(NEW.rejection_reason,'')))<3 AND NEW.status IN ('rejected','suspended') THEN RAISE EXCEPTION 'reason required'; END IF;
 PERFORM public.log_admin_action(auth.uid(),'listing_status_change','listing',NEW.id,coalesce(NEW.rejection_reason,OLD.rejection_reason,'Administrative status change'));
 END IF; RETURN NEW; END $$;
CREATE TRIGGER audit_staff_listing_change AFTER UPDATE OF status ON public.listings FOR EACH ROW EXECUTE FUNCTION public.audit_staff_listing_change();
CREATE OR REPLACE FUNCTION public.audit_staff_report_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN IF auth.uid() IS NOT NULL AND public.is_moderator(auth.uid()) AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.admin_notes IS DISTINCT FROM OLD.admin_notes) THEN
 PERFORM public.log_admin_action(auth.uid(),'report_review_update','report',NEW.id,coalesce(NEW.admin_notes,NEW.status)); END IF; RETURN NEW; END $$;
CREATE TRIGGER audit_staff_report_change AFTER UPDATE OF status,admin_notes ON public.reports FOR EACH ROW EXECUTE FUNCTION public.audit_staff_report_change();
REVOKE ALL ON FUNCTION public.admin_review_listings(text,text,text,text,timestamptz,text,text,text,integer,integer),public.admin_listing_history(uuid,integer,integer),public.admin_review_action(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_review_listings(text,text,text,text,timestamptz,text,text,text,integer,integer),public.admin_listing_history(uuid,integer,integer),public.admin_review_action(uuid,text,text) TO authenticated,service_role;