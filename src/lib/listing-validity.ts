/** Listing validity is an exact elapsed duration, including across leap years. */
export function listingExpiryIso(publishedAt = Date.now()): string {
  return new Date(publishedAt + 365 * 86_400_000).toISOString();
}

interface ListingPublicationState {
  status: string;
  expires_at?: string | null;
}

/** Owners may renew a live listing; new or expired publication requires independent review. */
export function sellerPublicationStatus(
  requested: "draft" | "active",
  current?: ListingPublicationState,
  now = Date.now(),
): "draft" | "pending" | "active" {
  if (requested === "draft") return "draft";
  const isLive = current?.status === "active" &&
    (!current.expires_at || Date.parse(current.expires_at) > now);
  return isLive ? "active" : "pending";
}
