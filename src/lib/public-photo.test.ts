import { describe, expect, it } from "vitest";
import { immediatePhotoSource, publicPhotoUrl, listingCardPath } from "./public-photo";

describe("immediate photo loading", () => {
  const path = "11111111-1111-4111-8111-111111111111/photo.webp";
  it("starts public listing requests without awaiting effects or signing", () => {
    expect(immediatePhotoSource("listings", path)).toBe(publicPhotoUrl("listings", path));
  });
  it("starts profile photos through the revocation-checking endpoint", () => {
    expect(immediatePhotoSource("avatars", path)).toBe(publicPhotoUrl("avatars", path));
  });
  it("does not expose private chat paths as public photos", () => {
    expect(immediatePhotoSource("chat-images", path)).toBeNull();
  });
  it("keeps local upload previews immediately available", () => {
    expect(immediatePhotoSource("listings", "blob:preview")).toBe("blob:preview");
  });
});

describe("listing card photo variants", () => {
  const paired = "11111111-1111-4111-8111-111111111111/listing/22222222-2222-4222-8222-222222222222.full.webp";
  it("derives only the paired sibling without changing the upload folder", () => {
    expect(listingCardPath(paired)).toBe(paired.replace(".full.webp", ".card"));
    expect(listingCardPath(paired.replace(".full.webp", ".webp"))).toBeNull();
    expect(listingCardPath("https://example.com/photo.webp")).toBeNull();
  });
  it("requests a card using the original reference while detail keeps the original", () => {
    expect(immediatePhotoSource("listings", paired, "card")).toBe(publicPhotoUrl("listings", paired) + "&variant=card");
    expect(immediatePhotoSource("listings", paired)).not.toContain("variant");
    expect(immediatePhotoSource("avatars", paired, "card")).not.toContain("variant");
    expect(immediatePhotoSource("listings", "blob:preview", "card")).toBe("blob:preview");
  });
});
