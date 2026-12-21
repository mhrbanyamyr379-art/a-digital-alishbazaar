/** Listing validity is an exact elapsed duration, including across leap years. */
export function listingExpiryIso(publishedAt = Date.now()): string {
  return new Date(publishedAt + 365 * 86_400_000).toISOString();
}

interface ListingPublicationState {
  status: string;
  expires_at?: string | null;
}

/** Sellers publish immediately; database guards enforce ownership and suspension rules. */
export function sellerPublicationStatus(
  requested: "draft" | "active",
  _current?: ListingPublicationState,
  _now = Date.now(),
): "draft" | "active" {
  return requested;
}
