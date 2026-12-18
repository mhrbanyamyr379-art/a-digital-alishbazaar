CREATE OR REPLACE FUNCTION public.register_push_token(
  _token text,
  _platform text DEFAULT 'android'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _uid uuid;
  _plat text;
  _affected integer;
BEGIN
  _uid := auth.uid();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _uid) THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
  END IF;

  IF _token IS NULL
     OR pg_catalog.length(pg_catalog.btrim(_token)) < 32
     OR pg_catalog.length(pg_catalog.btrim(_token)) > 4096 THEN
    RAISE EXCEPTION 'Invalid token length' USING ERRCODE = '22023';
  END IF;

  _plat := pg_catalog.lower(pg_catalog.btrim(COALESCE(_platform, 'android')));
  IF _plat NOT IN ('android', 'ios') THEN
    _plat := 'android';
  END IF;

  INSERT INTO public.user_push_tokens AS existing (user_id, token, platform, updated_at)
  VALUES (_uid, pg_catalog.btrim(_token), _plat, pg_catalog.now())
  ON CONFLICT (token) DO UPDATE
    SET platform = EXCLUDED.platform,
        updated_at = pg_catalog.now()
    WHERE existing.user_id = EXCLUDED.user_id;

  GET DIAGNOSTICS _affected = ROW_COUNT;
  IF _affected = 0 THEN
    RAISE EXCEPTION 'Device token is registered to another account' USING ERRCODE = '42501';
  END IF;

  RETURN pg_catalog.jsonb_build_object('success', true, 'platform', _plat);
END;
$$;

REVOKE ALL ON FUNCTION public.register_push_token(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_push_token(text, text) TO authenticated;