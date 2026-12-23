CREATE OR REPLACE FUNCTION public.moderation_normalized_title(_text text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT regexp_replace(translate(lower(coalesce(_text,'')),'كيى','کیی'),'[[:space:]‌‍ـًٌٍَُِّْ]+','','g'); $$;
CREATE OR REPLACE FUNCTION public.moderation_context(_listing_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('listing',to_jsonb(l),'images',coalesce((SELECT jsonb_agg(t.url) FROM (SELECT url FROM public.listing_images WHERE listing_id=l.id ORDER BY position,id LIMIT 6) t),'[]'::jsonb),
 'duplicate_title',EXISTS(SELECT 1 FROM public.listings other WHERE other.seller_id=l.seller_id AND other.id<>l.id AND other.created_at>now()-interval '30 days' AND other.status IN ('active','sold') AND public.moderation_normalized_title(other.title)=public.moderation_normalized_title(l.title)),
 'duplicate_path',EXISTS(SELECT 1 FROM public.listing_images a JOIN public.listing_images b ON a.url=b.url AND a.listing_id<>b.listing_id JOIN public.listings other ON other.id=b.listing_id WHERE a.listing_id=l.id AND other.seller_id=l.seller_id AND other.created_at>now()-interval '30 days' AND other.status IN ('active','sold')),
 'reports',(SELECT count(DISTINCT reporter_id) FROM public.reports WHERE listing_id=l.id AND status IN ('open','reviewing')),
 'reference_count',(SELECT count(*) FROM public.listings other WHERE other.id<>l.id AND other.category=l.category AND other.currency=l.currency AND other.status='active' AND other.price>0 AND NOT other.negotiable),
 'median_price',(SELECT percentile_cont(0.5) WITHIN GROUP(ORDER BY other.price) FROM public.listings other WHERE other.id<>l.id AND other.category=l.category AND other.currency=l.currency AND other.status='active' AND other.price>0 AND NOT other.negotiable))
 FROM public.listings l WHERE l.id=_listing_id; $$;
CREATE OR REPLACE FUNCTION public.moderation_duplicate_photo(_listing_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.listing_photo_hashes a JOIN public.listing_photo_hashes b ON a.sha256=b.sha256 AND a.seller_id=b.seller_id AND a.listing_id<>b.listing_id JOIN public.listings other ON other.id=b.listing_id WHERE a.listing_id=_listing_id AND other.created_at>now()-interval '30 days' AND other.status IN ('active','sold')); $$;
CREATE OR REPLACE FUNCTION public.audit_staff_listing_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE reason text; BEGIN IF auth.uid() IS NOT NULL AND public.is_moderator(auth.uid()) AND NEW.status IS DISTINCT FROM OLD.status THEN
 reason:=coalesce(NEW.rejection_reason,(SELECT banned_reason FROM public.profiles WHERE id=NEW.seller_id AND is_banned),OLD.rejection_reason);
 IF length(btrim(coalesce(reason,'')))<3 AND NEW.status IN ('rejected','suspended') THEN RAISE EXCEPTION 'reason required'; END IF;
 PERFORM public.log_admin_action(auth.uid(),'listing_status_change','listing',NEW.id,coalesce(reason,'Administrative status change'));
 END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.moderation_context(uuid),public.moderation_duplicate_photo(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.moderation_context(uuid),public.moderation_duplicate_photo(uuid) TO service_role;