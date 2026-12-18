CREATE OR REPLACE FUNCTION public.guard_listing_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_moderator(auth.uid()) THEN
    IF NEW.status::text NOT IN ('draft','pending') THEN
      RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
    END IF;
    NEW.is_featured := false;
    NEW.view_count := 0;
    NEW.favorites_count := 0;
    NEW.rejection_reason := NULL;
    NEW.moderated_by := NULL;
    NEW.moderated_at := NULL;
  ELSIF auth.uid() IS NOT NULL
        AND NEW.seller_id = auth.uid()
        AND NEW.status::text = 'active' THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.guard_listing_moderation_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _internal boolean := COALESCE(current_setting('app.internal_counter', true), 'off') = 'on';
BEGIN
  IF auth.uid() IS NOT NULL
     AND NEW.seller_id = auth.uid()
     AND NEW.status::text = 'active'
     AND (
       OLD.status::text IS DISTINCT FROM 'active'
       OR (
         OLD.expires_at IS NOT NULL
         AND OLD.expires_at <= now()
         AND NEW.expires_at IS DISTINCT FROM OLD.expires_at
       )
     ) THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;

  IF auth.uid() IS NULL OR public.is_moderator(auth.uid()) THEN
    RETURN NEW;
  END IF;
  IF NEW.seller_id IS DISTINCT FROM OLD.seller_id
     OR NEW.is_featured IS DISTINCT FROM OLD.is_featured
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.moderated_by IS DISTINCT FROM OLD.moderated_by
     OR NEW.moderated_at IS DISTINCT FROM OLD.moderated_at THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  IF NOT _internal AND (NEW.view_count IS DISTINCT FROM OLD.view_count
          OR NEW.favorites_count IS DISTINCT FROM OLD.favorites_count) THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status::text IN ('suspended','rejected','pending') AND NEW.status::text <> 'draft' THEN
      RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
    END IF;
    IF OLD.status::text IN ('suspended','rejected') THEN
      RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
    END IF;
    IF NEW.status::text IN ('suspended','rejected') THEN
      RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
    END IF;
    IF NEW.status::text = 'active' AND OLD.status::text NOT IN ('draft','expired','sold') THEN
      RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.admin_set_listing_status(_listing_id uuid, _status text, _reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _admin uuid; _old public.listings%ROWTYPE;
BEGIN
  _admin := public.require_moderator();
  IF _status NOT IN ('active','pending','rejected','suspended','sold','expired') THEN
    RAISE EXCEPTION 'invalid status' USING ERRCODE = '22023';
  END IF;
  IF _status IN ('rejected','suspended') AND coalesce(btrim(_reason),'') = '' THEN
    RAISE EXCEPTION 'reason required' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO _old FROM public.listings WHERE id = _listing_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'listing not found' USING ERRCODE = 'P0002'; END IF;
  IF _old.seller_id = _admin AND _status = 'active' AND _old.status::text IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  IF _old.status::text = _status THEN RETURN; END IF;

  UPDATE public.listings
     SET status = _status::listing_status,
         rejection_reason = CASE WHEN _status IN ('rejected','suspended') THEN btrim(_reason) ELSE NULL END,
         published_at = CASE WHEN _status = 'active' AND _old.status::text IS DISTINCT FROM 'active' THEN now() ELSE _old.published_at END,
         expires_at = CASE WHEN _status = 'active' AND _old.status::text IS DISTINCT FROM 'active' THEN now() + interval '365 days' ELSE _old.expires_at END,
         moderated_by = _admin, moderated_at = now()
   WHERE id = _listing_id;

  PERFORM public.log_admin_action(_admin, 'listing_' || _status, 'listing', _listing_id, _reason);
END; $function$;

CREATE OR REPLACE FUNCTION public.delete_message_for_everyone(_message_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _uid uuid; _m public.messages%ROWTYPE;
BEGIN
  _uid := auth.uid();
  IF _uid IS NULL THEN RETURN; END IF;
  SELECT * INTO _m FROM public.messages WHERE id = _message_id;
  IF NOT FOUND OR _m.sender_id <> _uid THEN RETURN; END IF;

  DELETE FROM storage.objects
   WHERE bucket_id = 'chat-images'
     AND name = ANY (_m.image_paths)
     AND (storage.foldername(name))[1] = _m.conversation_id::text
     AND (storage.foldername(name))[2] = _uid::text;

  UPDATE public.messages
     SET deleted_at = now(), body = NULL, image_paths = '{}'::text[]
   WHERE id = _message_id;
END; $function$;