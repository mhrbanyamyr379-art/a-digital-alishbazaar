CREATE OR REPLACE FUNCTION public.delete_message_for_everyone(_message_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _m public.messages%ROWTYPE;
BEGIN
  SELECT * INTO _m FROM public.messages WHERE id = _message_id;
  IF NOT FOUND THEN RETURN; END IF;
  UPDATE public.messages
     SET deleted_at = now(), body = NULL, image_paths = '{}'::text[]
   WHERE id = _message_id;
END; $function$;

REVOKE ALL ON FUNCTION public.delete_message_for_everyone(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_message_for_everyone(uuid) TO service_role;