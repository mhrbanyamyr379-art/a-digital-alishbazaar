-- Execute with the privileged Lovable Cloud SQL tool or a privileged test session.
-- The sandbox connection intentionally cannot update protected listing columns.
-- Uses existing profiles, never edits auth.users; all fixtures are rolled back.
BEGIN;

DO $$
DECLARE
  seller uuid;
  pair record;
  fixture uuid;
  state text;
BEGIN
  SELECT p.id INTO seller FROM public.profiles p
  WHERE NOT p.is_banned AND NOT EXISTS (
    SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role IN ('admin','moderator')
  ) LIMIT 1;
  IF seller IS NULL THEN RAISE EXCEPTION 'An unbanned non-staff profile is required'; END IF;
  SELECT category, id INTO pair FROM public.subcategories LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'An existing category pair is required'; END IF;
  PERFORM set_config('test.seller', seller::text, true);
  PERFORM set_config('test.category', pair.category, true);
  PERFORM set_config('test.subcategory', pair.id, true);
  FOREACH state IN ARRAY ARRAY['draft','expired','sold','active'] LOOP
    INSERT INTO public.listings (seller_id, title, category, subcategory, province, status)
    VALUES (seller, 'Rollback-only suspension regression', pair.category, pair.id, 'kabul', state::public.listing_status)
    RETURNING id INTO fixture;
    PERFORM set_config('test.' || state, fixture::text, true);
  END LOOP;
END;
$$;

-- Exercise the production triggers with the owner identity; RLS is unchanged.
SELECT set_config('request.jwt.claim.sub', current_setting('test.seller'), true);
DO $$
BEGIN
  INSERT INTO public.listings (seller_id, title, category, subcategory, province, status)
  VALUES (current_setting('test.seller')::uuid, 'Rollback-only normal publication',
    current_setting('test.category'), current_setting('test.subcategory'), 'kabul', 'active');
  UPDATE public.listings SET expires_at = now() + interval '30 days'
  WHERE id = current_setting('test.active')::uuid;
  IF NOT FOUND THEN RAISE EXCEPTION 'Normal renewal must remain available'; END IF;
END;
$$;

-- This suspension is visible only inside this transaction and never commits.
UPDATE public.profiles SET is_banned = true WHERE id = current_setting('test.seller')::uuid;
DO $$
DECLARE
  state text;
  denied boolean;
BEGIN
  FOREACH state IN ARRAY ARRAY['active','pending'] LOOP
    denied := false;
    BEGIN
      INSERT INTO public.listings (seller_id, title, category, subcategory, province, status)
      VALUES (current_setting('test.seller')::uuid, 'Rollback-only forbidden publication',
        current_setting('test.category'), current_setting('test.subcategory'), 'kabul', state::public.listing_status);
    EXCEPTION WHEN insufficient_privilege THEN
      IF SQLERRM <> 'not authorized' THEN RAISE; END IF;
      denied := true;
    END;
    IF NOT denied THEN RAISE EXCEPTION 'Suspended account inserted a % listing', state; END IF;
  END LOOP;

  FOREACH state IN ARRAY ARRAY['draft','expired','sold'] LOOP
    denied := false;
    BEGIN
      UPDATE public.listings SET status = 'active' WHERE id = current_setting('test.' || state)::uuid;
    EXCEPTION WHEN insufficient_privilege THEN
      IF SQLERRM <> 'not authorized' THEN RAISE; END IF;
      denied := true;
    END;
    IF NOT denied THEN RAISE EXCEPTION 'Suspended account reactivated a % listing', state; END IF;
  END LOOP;

  denied := false;
  BEGIN
    UPDATE public.listings SET expires_at = now() + interval '60 days'
    WHERE id = current_setting('test.active')::uuid;
  EXCEPTION WHEN insufficient_privilege THEN
    IF SQLERRM <> 'not authorized' THEN RAISE; END IF;
    denied := true;
  END;
  IF NOT denied THEN RAISE EXCEPTION 'Suspended account renewed an active listing'; END IF;

  INSERT INTO public.listings (seller_id, title, category, subcategory, province, status)
  VALUES (current_setting('test.seller')::uuid, 'Rollback-only private draft',
    current_setting('test.category'), current_setting('test.subcategory'), 'kabul', 'draft');
END;
$$;

-- Privileged publication cannot accidentally reactivate a suspended seller either.
SELECT set_config('request.jwt.claim.sub', '', true);
DO $$
DECLARE denied boolean := false;
BEGIN
  BEGIN
    UPDATE public.listings SET status = 'active' WHERE id = current_setting('test.draft')::uuid;
  EXCEPTION WHEN insufficient_privilege THEN denied := true;
  END;
  IF NOT denied THEN RAISE EXCEPTION 'Privileged publication bypassed seller suspension'; END IF;
END;
$$;

-- Restoring the account restores the existing publication behavior.
UPDATE public.profiles SET is_banned = false WHERE id = current_setting('test.seller')::uuid;
SELECT set_config('request.jwt.claim.sub', current_setting('test.seller'), true);
UPDATE public.listings SET status = 'active' WHERE id = current_setting('test.draft')::uuid;
ROLLBACK;