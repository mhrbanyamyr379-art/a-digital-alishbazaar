import { describe, expect, it, vi } from "vitest";
import { shareFallbackStore } from "./share-fallback";

describe("explicit copy fallback", () => {
  const data = { title: "ماشین خیاطی", text: "سالم & آماده فروش", url: "https://a-digital-alishbazaar.lovable.app/listing/ad-1" };
  it("preserves the actual listing URL and requires explicit completion", () => {
    const completed = vi.fn();
    shareFallbackStore.open(data, completed);
    expect(shareFallbackStore.getSnapshot()?.data.url).toBe("https://a-digital-alishbazaar.lovable.app/listing/ad-1");
    expect(completed).not.toHaveBeenCalled();
    shareFallbackStore.close();
    expect(shareFallbackStore.getSnapshot()).toBeNull();
  });
});