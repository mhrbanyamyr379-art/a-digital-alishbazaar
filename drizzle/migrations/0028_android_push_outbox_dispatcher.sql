ALTER TABLE public.push_outbox
  ADD COLUMN delivered_tokens text[] NOT NULL DEFAULT '{}'::text[];

CREATE INDEX idx_push_outbox_claim
  ON public.push_outbox(status, locked_until, created_at);

GRANT SELECT, UPDATE ON public.push_outbox TO service_role;
GRANT SELECT, DELETE ON public.user_push_tokens TO service_role;

CREATE FUNCTION public.claim_push_outbox(
  _worker text,
  _limit integer DEFAULT 10
)
RETURNS SETOF public.push_outbox
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH candidates AS (
    SELECT o.id
    FROM public.push_outbox o
    WHERE o.attempts < 5
      AND (
        o.status = 'pending'
        OR (o.status = 'processing' AND o.locked_until <= pg_catalog.now())
      )
      AND (o.locked_until IS NULL OR o.locked_until <= pg_catalog.now())
    ORDER BY o.created_at, o.id
    FOR UPDATE OF o SKIP LOCKED
    LIMIT GREATEST(1, LEAST(COALESCE(_limit, 10), 50))
  )
  UPDATE public.push_outbox o
  SET status = 'processing',
      attempts = o.attempts + 1,
      locked_until = pg_catalog.now() + pg_catalog.make_interval(secs => 120),
      locked_by = pg_catalog.left(pg_catalog.btrim(_worker), 100),
      last_error = NULL
  FROM candidates
  WHERE o.id = candidates.id
  RETURNING o.*;
$$;

CREATE FUNCTION public.record_push_delivery(
  _id uuid,
  _worker text,
  _token text,
  _fcm_message_id text
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  UPDATE public.push_outbox o
  SET delivered_tokens = pg_catalog.array_append(o.delivered_tokens, _token),
      fcm_message_id = pg_catalog.left(COALESCE(_fcm_message_id, ''), 500)
  WHERE o.id = _id
    AND o.status = 'processing'
    AND o.locked_by = _worker
    AND NOT _token = ANY(o.delivered_tokens)
    AND EXISTS (
      SELECT 1 FROM public.user_push_tokens t
      WHERE t.user_id = o.recipient_id AND t.token = _token
    );
$$;

CREATE FUNCTION public.settle_push_outbox(
  _id uuid,
  _worker text,
  _outcome text,
  _error text DEFAULT NULL,
  _retry_after integer DEFAULT 30
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF _outcome NOT IN ('sent', 'retry', 'failed') THEN
    RAISE EXCEPTION 'Invalid outbox outcome' USING ERRCODE = '22023';
  END IF;

  UPDATE public.push_outbox o
  SET status = CASE
        WHEN _outcome = 'sent' THEN 'sent'
        WHEN _outcome = 'retry' AND o.attempts < 5 THEN 'pending'
        ELSE 'failed'
      END,
      locked_until = CASE
        WHEN _outcome = 'retry' AND o.attempts < 5
        THEN pg_catalog.now() + pg_catalog.make_interval(
          secs => GREATEST(5, LEAST(COALESCE(_retry_after, 30), 300))
        )
        ELSE NULL
      END,
      locked_by = NULL,
      sent_at = CASE WHEN _outcome = 'sent' THEN pg_catalog.now() ELSE o.sent_at END,
      last_error = CASE WHEN _outcome = 'sent' THEN NULL ELSE pg_catalog.left(COALESCE(_error, ''), 500) END
  WHERE o.id = _id
    AND o.status = 'processing'
    AND o.locked_by = _worker;
END;
$$;

CREATE FUNCTION public.remove_push_token(_token text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  DELETE FROM public.user_push_tokens
  WHERE token = _token;
$$;

REVOKE ALL ON FUNCTION public.claim_push_outbox(text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_push_delivery(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.settle_push_outbox(uuid, text, text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.remove_push_token(text) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.claim_push_outbox(text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_push_delivery(uuid, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.settle_push_outbox(uuid, text, text, text, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.remove_push_token(text) TO service_role;