/** Listing validity is an exact elapsed duration, including across leap years. */
export function listingExpiryIso(publishedAt = Date.now()): string {
  return new Date(publishedAt + 365 * 86_400_000).toISOString();
}