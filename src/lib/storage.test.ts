import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ upload: vi.fn(), dimensions: [] as number[][], close: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: () => ({ upload: mocks.upload }) } },
}));
import { uploadImage, uploadChatImage } from "./storage";

describe("listing upload pairs", () => {
  beforeEach(() => {
    mocks.upload.mockReset().mockResolvedValue({ error: null });
    mocks.dimensions = [];
    mocks.close.mockClear();
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({ width: 1200, height: 1600, close: mocks.close }));
    vi.stubGlobal("document", { createElement: () => ({
      width: 0, height: 0,
      getContext: () => ({ drawImage: () => {} }),
      toBlob(callback: (b: Blob) => void, type: string, quality: number) {
        mocks.dimensions.push([this.width, this.height, quality]);
        callback(new Blob(["x".repeat(this.width)], { type }));
      },
    }) });
  });
  afterEach(() => vi.unstubAllGlobals());
  const owner = "11111111-1111-4111-8111-111111111111";
  const file = () => new File(["photo"], "test.jpg", { type: "image/jpeg" });
  it("keeps original quality and aspect ratio while uploading a smaller card in the same owner folder", async () => {
    const path = await uploadImage("listings", owner, "listing", file());
    expect(mocks.dimensions).toEqual([[1200, 1600, 0.82], [360, 480, 0.72]]);
    expect(path).toMatch(/\.full\.webp$/);
    expect(mocks.upload.mock.calls[0]?.[0]).toBe(path.replace(".full.webp", ".card"));
    expect(mocks.upload.mock.calls[1]?.[0]).toBe(path);
    expect(mocks.upload.mock.calls[0]?.[1].size).toBeLessThan(mocks.upload.mock.calls[1]?.[1].size);
    expect(path.startsWith(`${owner}/listing/`)).toBe(true);
    expect(mocks.close).toHaveBeenCalledTimes(2);
  });
  it("does not block publication when a card upload fails", async () => {
    mocks.upload.mockResolvedValueOnce({ error: { message: "card failed" } });
    const path = await uploadImage("listings", owner, "listing", file());
    expect(path).not.toContain(".full.");
    expect(mocks.upload).toHaveBeenCalledTimes(2);
  });
  it("keeps an undecodable image usable without pretending it has a card", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("unsupported")));
    const original = file();
    const path = await uploadImage("listings", owner, "listing", original);
    expect(path).not.toContain(".full.");
    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.upload.mock.calls[0]?.[1]).toBe(original);
  });
  it("still reports original upload failures", async () => {
    mocks.upload.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: new Error("original failed") });
    await expect(uploadImage("listings", owner, "listing", file())).rejects.toThrow("original failed");
  });
  it("does not add derivatives to avatars or private chat", async () => {
    expect(await uploadImage("avatars", owner, "me", file())).not.toContain(".full.");
    expect(mocks.upload).toHaveBeenCalledTimes(1);
    mocks.upload.mockClear();
    expect(await uploadChatImage("conversation", owner, file())).toMatch(new RegExp(`^conversation/${owner}/`));
    expect(mocks.upload).toHaveBeenCalledTimes(1);
    expect(mocks.dimensions.every((d) => d[2] === 0.82)).toBe(true);
  });
});
