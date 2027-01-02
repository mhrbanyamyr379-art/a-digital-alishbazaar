import { z } from "zod";

export const photoPathSchema = z.string().min(1).max(500).regex(
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)+$/,
);

/** Paired uploads only; legacy paths incur no extra storage request. */
export function listingCardPath(path: string): string | null {
  return /\/[0-9a-f-]{36}\.full\.(webp|jpg)$/.test(path)
    ? path.replace(/\.full\.(webp|jpg)$/, ".card") : null;
}

export function publicPhotoUrl(bucket: "listings" | "avatars", path: string, variant: "original" | "card" = "original") {
  return `/api/public/photo?bucket=${bucket}&path=${encodeURIComponent(path)}${bucket === "listings" && variant === "card" ? "&variant=card" : ""}`;
}

/** Public photos have a usable source on the first render, before effects run. */
export function immediatePhotoSource(bucket: "listings" | "avatars" | "chat-images", path?: string | null, variant: "original" | "card" = "original"): string | null {
  if (!path) return null;
  if (/^(https?:|blob:|data:)/.test(path)) return path;
  return bucket === "chat-images" ? null : publicPhotoUrl(bucket, path, variant);
}