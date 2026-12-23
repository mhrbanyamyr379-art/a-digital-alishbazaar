CREATE TABLE public.moderation_owners (user_id uuid PRIMARY KEY REFERENCES public.profiles(id));
GRANT ALL ON public.moderation_owners TO service_role;
ALTER TABLE public.moderation_owners ENABLE ROW LEVEL SECURITY;
INSERT INTO public.moderation_owners(user_id) SELECT u.id FROM auth.users u JOIN public.profiles p ON p.id=u.id WHERE lower(u.email)='samimohammedi330@gmail.com' AND u.email_confirmed_at IS NOT NULL;
DO $$ BEGIN IF (SELECT count(*) FROM public.moderation_owners)<>1 THEN RAISE EXCEPTION 'Expected exactly one confirmed owner'; END IF; END $$;
CREATE TABLE public.listing_review_states (listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE, reasons text[] NOT NULL DEFAULT '{}', checked_at timestamptz, cleared_at timestamptz, cleared_by uuid, cleared_signature text, removed_at timestamptz, review_note text);
GRANT ALL ON public.listing_review_states TO service_role;
ALTER TABLE public.listing_review_states ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.moderation_jobs (listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE, revision bigint NOT NULL DEFAULT 1, processed_revision bigint NOT NULL DEFAULT 0, locked_until timestamptz, worker text, attempts integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.moderation_jobs TO service_role;
ALTER TABLE public.moderation_jobs ENABLE ROW LEVEL SECURITY;
CREATE INDEX moderation_jobs_pending ON public.moderation_jobs(updated_at,listing_id) WHERE revision>processed_revision;
CREATE TABLE public.listing_photo_hashes (listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE, seller_id uuid NOT NULL REFERENCES public.profiles(id), path text NOT NULL, sha256 text NOT NULL, PRIMARY KEY(listing_id,path));
GRANT ALL ON public.listing_photo_hashes TO service_role;
ALTER TABLE public.listing_photo_hashes ENABLE ROW LEVEL SECURITY;
CREATE INDEX listing_photo_hashes_seller ON public.listing_photo_hashes(seller_id,sha256);
CREATE TABLE public.seller_verifications (seller_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, verified boolean NOT NULL DEFAULT false, verified_at timestamptz, revoked_at timestamptz, reviewed_by uuid REFERENCES public.profiles(id), review_reason text NOT NULL);
GRANT ALL ON public.seller_verifications TO service_role;
ALTER TABLE public.seller_verifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX seller_verifications_reviewer ON public.seller_verifications(reviewed_by);
CREATE OR REPLACE FUNCTION public.guard_moderation_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); BEGIN
 IF TG_OP='DELETE' THEN
  IF OLD.role='admin' THEN RAISE EXCEPTION 'Main administrator is protected' USING ERRCODE='42501'; END IF;
  IF uid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.moderation_owners WHERE user_id=uid) THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
  RETURN OLD;
 END IF;
 IF NEW.role='admin' AND NOT EXISTS(SELECT 1 FROM public.moderation_owners WHERE user_id=NEW.user_id) THEN RAISE EXCEPTION 'Main administrator is exclusive' USING ERRCODE='42501'; END IF;
 IF TG_OP='UPDATE' AND OLD.role='admin' AND (NEW.role<>OLD.role OR NEW.user_id<>OLD.user_id) THEN RAISE EXCEPTION 'Main administrator is protected' USING ERRCODE='42501'; END IF;
 IF (NEW.role<>'user' OR TG_OP='UPDATE') AND uid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.moderation_owners WHERE user_id=uid) THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER guard_moderation_role BEFORE INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.guard_moderation_role();
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM authenticated,anon;
CREATE OR REPLACE FUNCTION public.admin_set_moderator(_user_id uuid,_enabled boolean,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=public.require_moderator(); BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.moderation_owners WHERE user_id=uid) THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 IF _user_id=uid OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=_user_id AND NOT is_banned) THEN RAISE EXCEPTION 'Invalid staff target'; END IF;
 IF length(btrim(coalesce(_reason,'')))<3 OR length(_reason)>1000 THEN RAISE EXCEPTION 'reason required'; END IF;
 IF _enabled THEN INSERT INTO public.user_roles(user_id,role) VALUES(_user_id,'moderator') ON CONFLICT DO NOTHING;
 ELSE DELETE FROM public.user_roles WHERE user_id=_user_id AND role='moderator'; END IF;
 PERFORM public.log_admin_action(uid,CASE WHEN _enabled THEN 'moderator_granted' ELSE 'moderator_revoked' END,'user',_user_id,_reason);
END $$;
CREATE OR REPLACE FUNCTION public.admin_permissions() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=public.require_moderator(); BEGIN RETURN jsonb_build_object('main_admin',EXISTS(SELECT 1 FROM public.moderation_owners WHERE user_id=uid),'admin',public.has_role(uid,'admin')); END $$;
CREATE OR REPLACE FUNCTION public.enqueue_moderation_job() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE lid uuid; BEGIN
 IF TG_TABLE_NAME='listings' THEN lid:=NEW.id; ELSE lid:=coalesce(NEW.listing_id,OLD.listing_id); END IF;
 IF lid IS NOT NULL THEN INSERT INTO public.moderation_jobs(listing_id) VALUES(lid) ON CONFLICT(listing_id) DO UPDATE SET revision=moderation_jobs.revision+1,attempts=0,updated_at=now(); END IF;
 RETURN coalesce(NEW,OLD);
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Review enqueue failed'; RETURN coalesce(NEW,OLD); END $$;
CREATE TRIGGER moderation_listing_insert AFTER INSERT ON public.listings FOR EACH ROW EXECUTE FUNCTION public.enqueue_moderation_job();
CREATE TRIGGER moderation_listing_edit AFTER UPDATE OF title,description,price,negotiable,contact_phone,contact_whatsapp ON public.listings FOR EACH ROW WHEN (OLD.title IS DISTINCT FROM NEW.title OR OLD.description IS DISTINCT FROM NEW.description OR OLD.price IS DISTINCT FROM NEW.price OR OLD.negotiable IS DISTINCT FROM NEW.negotiable OR OLD.contact_phone IS DISTINCT FROM NEW.contact_phone OR OLD.contact_whatsapp IS DISTINCT FROM NEW.contact_whatsapp) EXECUTE FUNCTION public.enqueue_moderation_job();
CREATE TRIGGER moderation_images AFTER INSERT OR UPDATE OR DELETE ON public.listing_images FOR EACH ROW EXECUTE FUNCTION public.enqueue_moderation_job();
CREATE TRIGGER moderation_reports AFTER INSERT OR UPDATE OF status ON public.reports FOR EACH ROW EXECUTE FUNCTION public.enqueue_moderation_job();
INSERT INTO public.moderation_jobs(listing_id) SELECT id FROM public.listings;
CREATE OR REPLACE FUNCTION public.claim_moderation_jobs(_worker text,_limit integer DEFAULT 2) RETURNS SETOF public.moderation_jobs LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 WITH candidates AS (SELECT listing_id FROM public.moderation_jobs WHERE revision>processed_revision AND attempts<5 AND (locked_until IS NULL OR locked_until<now()) ORDER BY updated_at,listing_id LIMIT least(greatest(_limit,1),3) FOR UPDATE SKIP LOCKED)
 UPDATE public.moderation_jobs j SET locked_until=now()+interval '120 seconds',worker=_worker,attempts=attempts+1 FROM candidates c WHERE j.listing_id=c.listing_id RETURNING j.* $$;
CREATE OR REPLACE FUNCTION public.settle_moderation_job(_listing_id uuid,_worker text,_revision bigint,_reasons text[],_signature text,_success boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.moderation_jobs WHERE listing_id=_listing_id AND worker=_worker AND locked_until>now() AND revision=_revision) THEN RETURN; END IF;
 IF _success THEN
 INSERT INTO public.listing_review_states(listing_id,reasons,checked_at) VALUES(_listing_id,_reasons,now()) ON CONFLICT(listing_id) DO UPDATE SET reasons=CASE WHEN listing_review_states.cleared_signature=_signature THEN '{}'::text[] ELSE excluded.reasons END,checked_at=now(),cleared_at=CASE WHEN listing_review_states.cleared_signature=_signature THEN listing_review_states.cleared_at ELSE NULL END;
 END IF;
 UPDATE public.moderation_jobs SET processed_revision=CASE WHEN _success THEN _revision ELSE processed_revision END,worker=NULL,locked_until=CASE WHEN _success THEN NULL ELSE now()+interval '60 seconds' END WHERE listing_id=_listing_id AND worker=_worker;
END $$;
CREATE OR REPLACE FUNCTION public.guard_report_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' AND auth.uid() IS NOT NULL THEN
 IF NEW.reporter_id<>auth.uid() THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.reporter_id::text,0));
 IF NEW.listing_id IS NOT NULL AND EXISTS(SELECT 1 FROM public.reports WHERE reporter_id=NEW.reporter_id AND listing_id=NEW.listing_id) THEN RAISE EXCEPTION 'duplicate report' USING ERRCODE='23505'; END IF;
 IF (SELECT count(*) FROM public.reports WHERE reporter_id=NEW.reporter_id AND created_at>now()-interval '1 hour')>=20 THEN RAISE EXCEPTION 'report rate limit' USING ERRCODE='P0001'; END IF;
 IF length(btrim(NEW.reason)) NOT BETWEEN 1 AND 200 OR length(coalesce(NEW.details,''))>2000 THEN RAISE EXCEPTION 'Invalid report'; END IF;
 NEW.status:='open'; NEW.admin_notes:=NULL; NEW.reviewed_by:=NULL; NEW.reviewed_at:=NULL; NEW.created_at:=now(); NEW.updated_at:=now();
 END IF; RETURN NEW; END $$;
CREATE TRIGGER guard_report_submission BEFORE INSERT ON public.reports FOR EACH ROW EXECUTE FUNCTION public.guard_report_submission();
CREATE UNIQUE INDEX reports_one_per_listing ON public.reports(reporter_id,listing_id) WHERE listing_id IS NOT NULL;
CREATE INDEX reports_reporter_time ON public.reports(reporter_id,created_at DESC);
CREATE INDEX reports_listing_status ON public.reports(listing_id,status);
CREATE OR REPLACE FUNCTION public.admin_set_seller_verification(_seller_id uuid,_verified boolean,_reason text,_real_review boolean DEFAULT false) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=public.require_moderator(); BEGIN
 IF NOT public.has_role(uid,'admin') THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 IF _verified AND NOT coalesce(_real_review,false) THEN RAISE EXCEPTION 'Real review required'; END IF;
 IF length(btrim(coalesce(_reason,'')))<3 OR length(_reason)>1000 THEN RAISE EXCEPTION 'reason required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=_seller_id AND NOT is_banned) THEN RAISE EXCEPTION 'Invalid seller'; END IF;
 INSERT INTO public.seller_verifications(seller_id,verified,verified_at,revoked_at,reviewed_by,review_reason) VALUES(_seller_id,_verified,CASE WHEN _verified THEN now() END,CASE WHEN NOT _verified THEN now() END,uid,btrim(_reason)) ON CONFLICT(seller_id) DO UPDATE SET verified=excluded.verified,verified_at=CASE WHEN _verified THEN now() ELSE seller_verifications.verified_at END,revoked_at=CASE WHEN NOT _verified THEN now() ELSE seller_verifications.revoked_at END,reviewed_by=uid,review_reason=btrim(_reason);
 PERFORM public.log_admin_action(uid,CASE WHEN _verified THEN 'seller_verified' ELSE 'seller_verification_revoked' END,'user',_seller_id,_reason);
END $$;
CREATE OR REPLACE FUNCTION public.public_seller_verification(_seller_id uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT jsonb_build_object('verified',coalesce((SELECT v.verified FROM public.seller_verifications v JOIN public.profiles p ON p.id=v.seller_id WHERE v.seller_id=_seller_id AND NOT p.is_banned),false)); $$;
CREATE OR REPLACE FUNCTION public.admin_verification_details(_seller_ids uuid[]) RETURNS SETOF public.seller_verifications LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.require_moderator(); RETURN QUERY SELECT * FROM public.seller_verifications WHERE seller_id=ANY(_seller_ids[1:100]); END $$;
REVOKE ALL ON FUNCTION public.claim_moderation_jobs(text,integer),public.settle_moderation_job(uuid,text,bigint,text[],text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_moderation_jobs(text,integer),public.settle_moderation_job(uuid,text,bigint,text[],text,boolean) TO service_role;
REVOKE ALL ON FUNCTION public.admin_set_moderator(uuid,boolean,text),public.admin_permissions(),public.admin_set_seller_verification(uuid,boolean,text,boolean),public.admin_verification_details(uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_set_moderator(uuid,boolean,text),public.admin_permissions(),public.admin_set_seller_verification(uuid,boolean,text,boolean),public.admin_verification_details(uuid[]) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.public_seller_verification(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_seller_verification(uuid) TO anon,authenticated,service_role;