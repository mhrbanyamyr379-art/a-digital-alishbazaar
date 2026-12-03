-- Retire the reverse-block lookup without breaking older callers' schema.
CREATE OR REPLACE FUNCTION public.am_i_blocked_by(_other_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY INVOKER
SET search_path TO 'public'
AS $$ SELECT false; $$;
REVOKE ALL ON FUNCTION public.am_i_blocked_by(uuid) FROM PUBLIC, anon, authenticated;
COMMENT ON FUNCTION public.am_i_blocked_by(uuid) IS 'DEPRECATED: private blocking decisions must not be queried by the blocked user. No block records are read.';

-- Keep enforcement, but do not disclose the private reason for failure.
CREATE OR REPLACE FUNCTION public.check_message_not_blocked()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _c public.conversations%ROWTYPE; _other uuid;
BEGIN
  SELECT * INTO _c FROM public.conversations WHERE id = NEW.conversation_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  _other := CASE WHEN NEW.sender_id = _c.buyer_id THEN _c.seller_id ELSE _c.buyer_id END;
  IF EXISTS (SELECT 1 FROM public.blocks WHERE blocker_id = _other AND blocked_id = NEW.sender_id) THEN
    RAISE EXCEPTION 'Unable to send message';
  END IF;
  RETURN NEW;
END;
$$;