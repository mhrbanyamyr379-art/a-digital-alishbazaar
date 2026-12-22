CREATE TABLE public.listing_push_outbox (
 id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
 notification_id uuid NOT NULL UNIQUE REFERENCES public.notifications(id) ON DELETE CASCADE,
 listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','sent','failed')),
 attempts integer NOT NULL DEFAULT 0,
 delivered_tokens text[] NOT NULL DEFAULT '{}',
 locked_until timestamptz,
 locked_by text,
 last_error text,
 created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
 sent_at timestamptz
);
REVOKE ALL ON public.listing_push_outbox FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.listing_push_outbox TO service_role;
ALTER TABLE public.listing_push_outbox ENABLE ROW LEVEL SECURITY;
CREATE INDEX listing_push_pending_idx ON public.listing_push_outbox(status,created_at,id);
CREATE INDEX listing_push_listing_idx ON public.listing_push_outbox(listing_id);
CREATE INDEX listing_push_recipient_idx ON public.listing_push_outbox(recipient_id);
CREATE FUNCTION public.enqueue_listing_push() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.type NOT IN ('listing_active','listing_sold','listing_expired','listing_expiring','listing_renewed','listing_rejected','listing_suspended') OR NEW.listing_id IS NULL THEN RETURN NEW; END IF;
 IF EXISTS (SELECT 1 FROM public.listings l WHERE l.id=NEW.listing_id AND l.seller_id=NEW.user_id)
 AND EXISTS (SELECT 1 FROM public.user_push_tokens t WHERE t.user_id=NEW.user_id AND t.platform='android') THEN
 INSERT INTO public.listing_push_outbox(notification_id,listing_id,recipient_id) VALUES(NEW.id,NEW.listing_id,NEW.user_id) ON CONFLICT(notification_id) DO NOTHING;
 END IF;
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN
 RAISE WARNING 'Listing push enqueue failed';
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.enqueue_listing_push() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER trg_enqueue_listing_push AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.enqueue_listing_push();
CREATE FUNCTION public.claim_listing_push(_worker text,_limit integer DEFAULT 3) RETURNS SETOF public.listing_push_outbox LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 WITH candidates AS (
 SELECT o.id FROM public.listing_push_outbox o WHERE o.attempts<5 AND (o.status='pending' OR (o.status='processing' AND o.locked_until<=pg_catalog.now())) AND (o.locked_until IS NULL OR o.locked_until<=pg_catalog.now()) ORDER BY o.created_at,o.id FOR UPDATE OF o SKIP LOCKED LIMIT GREATEST(1,LEAST(COALESCE(_limit,3),10))
 ) UPDATE public.listing_push_outbox o SET status='processing',attempts=o.attempts+1,locked_until=pg_catalog.now()+interval '120 seconds',locked_by=pg_catalog.left(_worker,100),last_error=NULL FROM candidates c WHERE o.id=c.id RETURNING o.*;
$$;
CREATE FUNCTION public.record_listing_push_delivery(_id uuid,_worker text,_token text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 UPDATE public.listing_push_outbox SET delivered_tokens=pg_catalog.array_append(delivered_tokens,_token) WHERE id=_id AND status='processing' AND locked_by=_worker AND NOT (_token=ANY(delivered_tokens));
$$;
CREATE FUNCTION public.settle_listing_push(_id uuid,_worker text,_outcome text,_error text DEFAULT NULL,_retry_after integer DEFAULT 30) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF _outcome NOT IN ('sent','retry','failed') THEN RAISE EXCEPTION 'Invalid outcome'; END IF;
 UPDATE public.listing_push_outbox o SET status=CASE WHEN _outcome='sent' THEN 'sent' WHEN _outcome='retry' AND o.attempts<5 THEN 'pending' ELSE 'failed' END,locked_until=CASE WHEN _outcome='retry' AND o.attempts<5 THEN pg_catalog.now()+pg_catalog.make_interval(secs=>GREATEST(5,LEAST(COALESCE(_retry_after,30),300))) ELSE NULL END,locked_by=NULL,last_error=CASE WHEN _outcome='sent' THEN NULL ELSE pg_catalog.left(_error,500) END,sent_at=CASE WHEN _outcome='sent' THEN pg_catalog.now() ELSE o.sent_at END WHERE o.id=_id AND o.status='processing' AND o.locked_by=_worker;
END; $$;
REVOKE ALL ON FUNCTION public.claim_listing_push(text,integer),public.record_listing_push_delivery(uuid,text,text),public.settle_listing_push(uuid,text,text,text,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_listing_push(text,integer),public.record_listing_push_delivery(uuid,text,text),public.settle_listing_push(uuid,text,text,text,integer) TO service_role;