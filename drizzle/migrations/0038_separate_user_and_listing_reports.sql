CREATE OR REPLACE FUNCTION public.guard_report_submission() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' AND auth.uid() IS NOT NULL THEN
 IF NEW.reporter_id<>auth.uid() THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.reporter_id::text,0));
 IF NEW.listing_id IS NULL AND NEW.reported_user_id IS NULL THEN RAISE EXCEPTION 'Report target required'; END IF;
 IF NEW.listing_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.listings WHERE id=NEW.listing_id AND (status='active' OR seller_id=auth.uid() OR public.is_moderator(auth.uid()))) THEN RAISE EXCEPTION 'Report target unavailable'; END IF;
 IF NEW.reported_user_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=NEW.reported_user_id) THEN RAISE EXCEPTION 'Report target unavailable'; END IF;
 IF EXISTS(SELECT 1 FROM public.reports WHERE reporter_id=NEW.reporter_id AND ((NEW.listing_id IS NOT NULL AND listing_id=NEW.listing_id) OR (NEW.listing_id IS NULL AND listing_id IS NULL AND reported_user_id=NEW.reported_user_id))) THEN RAISE EXCEPTION 'duplicate report' USING ERRCODE='23505'; END IF;
 IF (SELECT count(*) FROM public.reports WHERE reporter_id=NEW.reporter_id AND created_at>now()-interval '1 hour')>=20 THEN RAISE EXCEPTION 'report rate limit' USING ERRCODE='P0001'; END IF;
 IF length(btrim(NEW.reason)) NOT BETWEEN 1 AND 200 OR length(coalesce(NEW.details,''))>2000 THEN RAISE EXCEPTION 'Invalid report'; END IF;
 NEW.status:='open'; NEW.admin_notes:=NULL; NEW.reviewed_by:=NULL; NEW.reviewed_at:=NULL; NEW.created_at:=now(); NEW.updated_at:=now();
 END IF; RETURN NEW; END $$;
CREATE INDEX reports_user_target ON public.reports(reporter_id,reported_user_id) WHERE listing_id IS NULL AND reported_user_id IS NOT NULL;