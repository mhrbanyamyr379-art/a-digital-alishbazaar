-- =============================================================================
-- STAGE 1 (FINAL VALIDATED): Android Push Notification Database Objects
-- =============================================================================

-- 1. Create public.user_push_tokens
CREATE TABLE public.user_push_tokens (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  platform text NOT NULL DEFAULT 'android',
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX idx_user_push_tokens_user_id ON public.user_push_tokens(user_id);

-- Enable Row Level Security and revoke all direct table access
ALTER TABLE public.user_push_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_push_tokens FROM PUBLIC, anon, authenticated;


-- 2. Create public.push_outbox
CREATE TABLE public.push_outbox (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  message_id uuid NOT NULL,
  conversation_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  preview text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  locked_by text,
  fcm_message_id text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  sent_at timestamptz,
  CONSTRAINT push_outbox_unique_msg_recipient UNIQUE (message_id, recipient_id)
);

CREATE INDEX idx_push_outbox_pending 
  ON public.push_outbox(status, created_at) 
  WHERE status = 'pending';

-- Enable Row Level Security and lock down all direct table access
ALTER TABLE public.push_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_outbox FROM PUBLIC, anon, authenticated;


-- 3. Secure Token RPC Functions (SECURITY DEFINER with empty search_path)

-- Register / Upsert device token
CREATE FUNCTION public.register_push_token(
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

  -- Atomic reassignment: transfers the physical device token to the newly authenticated user
  INSERT INTO public.user_push_tokens (user_id, token, platform, updated_at)
  VALUES (_uid, pg_catalog.btrim(_token), _plat, pg_catalog.now())
  ON CONFLICT (token) DO UPDATE
  SET user_id = EXCLUDED.user_id,
      platform = EXCLUDED.platform,
      updated_at = pg_catalog.now();

  RETURN pg_catalog.jsonb_build_object('success', true, 'platform', _plat);
END;
$$;

REVOKE ALL ON FUNCTION public.register_push_token(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_push_token(text, text) TO authenticated;

-- Unregister device token on logout
CREATE FUNCTION public.unregister_push_token(
  _token text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _uid uuid;
BEGIN
  _uid := auth.uid();
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.user_push_tokens
  WHERE user_id = _uid AND token = pg_catalog.btrim(_token);

  RETURN pg_catalog.jsonb_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.unregister_push_token(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unregister_push_token(text) TO authenticated;


-- 4. Independent Outbox Trigger Function and Trigger

CREATE FUNCTION public.push_outbox_enqueue()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _conv public.conversations%ROWTYPE;
  _recipient uuid;
  _preview text;
BEGIN
  -- 1. Find conversation
  SELECT * INTO _conv FROM public.conversations WHERE id = NEW.conversation_id;
  IF NOT FOUND THEN RETURN NEW; END IF;

  -- 2. Explicit participant validation
  IF NEW.sender_id = _conv.buyer_id THEN
    _recipient := _conv.seller_id;
  ELSIF NEW.sender_id = _conv.seller_id THEN
    _recipient := _conv.buyer_id;
  ELSE
    -- Foreign or invalid sender: exit immediately without enqueueing
    RETURN NEW;
  END IF;

  -- 3. Only enqueue if recipient has at least one registered push token
  IF EXISTS (SELECT 1 FROM public.user_push_tokens WHERE user_id = _recipient) THEN
    _preview := CASE NEW.type
      WHEN 'image' THEN '📷 تصویر'
      WHEN 'listing' THEN '🔗 آگهی'
      ELSE COALESCE(NEW.body, '')
    END;

    INSERT INTO public.push_outbox (
      message_id,
      conversation_id,
      sender_id,
      recipient_id,
      preview,
      status,
      attempts
    ) VALUES (
      NEW.id,
      NEW.conversation_id,
      NEW.sender_id,
      _recipient,
      pg_catalog.left(_preview, 120),
      'pending',
      0
    )
    ON CONFLICT (message_id, recipient_id) DO NOTHING;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Safeguard: outbox errors never block message delivery or in-app notifications
  RAISE WARNING 'push_outbox_enqueue error for message %: %', NEW.id, SQLERRM;
  RETURN NEW;
END;
$$;

-- Explicitly revoke EXECUTE so no client or role can call the trigger function directly
REVOKE ALL ON FUNCTION public.push_outbox_enqueue() FROM PUBLIC, anon, authenticated;

-- Create AFTER INSERT trigger directly (preserves trg_on_message_insert untouched)
CREATE TRIGGER trg_push_outbox_enqueue
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.push_outbox_enqueue();