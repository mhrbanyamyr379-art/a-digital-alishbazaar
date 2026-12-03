-- Run with: psql -v ON_ERROR_STOP=1 -f tests/block-privacy.sql
-- All test data and temporary schema are rolled back.
BEGIN;

DO $$
BEGIN
  IF has_function_privilege('authenticated', 'public.am_i_blocked_by(uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.am_i_blocked_by(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Private reverse-block lookup is still accessible';
  END IF;
  IF (SELECT prosecdef FROM pg_proc WHERE oid = 'public.am_i_blocked_by(uuid)'::regprocedure) THEN
    RAISE EXCEPTION 'Retired lookup must not bypass row-level protection';
  END IF;
END;
$$;

-- Exercise production message inserts; nothing commits or delivers notifications.
DO $$
DECLARE
  members uuid[];
  conversation uuid;
  rejected boolean := false;
BEGIN
  SELECT ARRAY[a.id, b.id] INTO members
    FROM public.profiles a CROSS JOIN public.profiles b
    WHERE a.id <> b.id AND NOT EXISTS (
      SELECT 1 FROM public.blocks WHERE blocker_id = b.id AND blocked_id = a.id
    ) LIMIT 1;
  IF members IS NULL THEN
    RAISE EXCEPTION 'Two initially unblocked profiles required for enforcement test';
  END IF;
  -- Isolated fixture; existing records are restored at ROLLBACK.
  SELECT id INTO conversation FROM public.conversations
    WHERE buyer_id = members[1] AND seller_id = members[2] LIMIT 1;
  IF conversation IS NULL THEN
    conversation := gen_random_uuid();
    INSERT INTO public.conversations (id, buyer_id, seller_id)
      VALUES (conversation, members[1], members[2]);
  END IF;
  INSERT INTO public.messages (conversation_id, sender_id, body)
    VALUES (conversation, members[1], 'Rollback-only security regression');
  INSERT INTO public.blocks (blocker_id, blocked_id) VALUES (members[2], members[1]);
  BEGIN
    INSERT INTO public.messages (conversation_id, sender_id, body)
      VALUES (conversation, members[1], 'Rollback-only blocked regression');
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Unable to send message' THEN
      RAISE EXCEPTION 'Blocked delivery exposed a private reason';
    END IF;
    rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'Blocked delivery was allowed'; END IF;
END;
$$;

ROLLBACK;