CREATE OR REPLACE FUNCTION public.guard_suspended_listing_publication()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('active', 'pending') AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.is_banned AND (p.id = NEW.seller_id OR p.id = (SELECT auth.uid()))
  ) THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.guard_suspended_listing_publication() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_guard_suspended_listing_insert
BEFORE INSERT ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.guard_suspended_listing_publication();
CREATE TRIGGER trg_guard_suspended_listing_update
BEFORE UPDATE OF status, seller_id, published_at, expires_at ON public.listings
FOR EACH ROW EXECUTE FUNCTION public.guard_suspended_listing_publication();