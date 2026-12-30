import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { chatPhotoPathSchema } from "./chat-photo";

const buyer = "11111111-1111-4111-8111-111111111111";
const seller = "22222222-2222-4222-8222-222222222222";
const conversationId = "33333333-3333-4333-8333-333333333333";
const path = `${conversationId}/${seller}/photo.webp`;
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), from: vi.fn(), fetch: vi.fn(), createClient: vi.fn() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.createClient }));
import { serveChatPhoto } from "./chat-photo.server";

function request(photo = path, signedIn = true) {
  return new Request(`https://alish.example/api/chat-photo?path=${encodeURIComponent(photo)}`, {
    headers: signedIn ? { Authorization: "Bearer test-session" } : {},
  });
}

describe("private chat photos check access on every request", () => {
  let conversation: { id: string; buyer_id: string; seller_id: string } | null;
  let messages: { id: string }[];
  let queryError: boolean;
  const filters: [string, string, unknown][] = [];
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("SUPABASE_URL", "https://storage.example");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test-publishable");
    vi.stubGlobal("fetch", mocks.fetch);
    filters.length = 0;
    queryError = false;
    conversation = { id: conversationId, buyer_id: buyer, seller_id: seller };
    messages = [{ id: "message" }];
    mocks.getUser.mockResolvedValue({ data: { user: { id: buyer } }, error: null });
    mocks.from.mockImplementation((table: string) => {
      const query = {
        select: () => query,
        eq: (field: string, value: unknown) => { filters.push(["eq", field, value]); return query; },
        contains: (field: string, value: unknown) => { filters.push(["contains", field, value]); return query; },
        is: (field: string, value: unknown) => { filters.push(["is", field, value]); return query; },
        not: (field: string, op: string, value: unknown) => { filters.push([op, field, value]); return query; },
        maybeSingle: async () => ({ data: conversation, error: queryError ? {} : null }),
        limit: async () => ({ data: table === "messages" ? messages : [], error: queryError ? {} : null }),
      };
      return query;
    });
    mocks.createClient.mockReturnValue({ auth: { getUser: mocks.getUser }, from: mocks.from });
    mocks.fetch.mockImplementation(async () => new Response("photo bytes", { headers: { "Content-Type": "image/webp" } }));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it("streams bytes with no cache or bearer link and preserves caller permissions", async () => {
    const response = await serveChatPhoto(request());
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("photo bytes");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(response.headers.get("CDN-Cache-Control")).toBe("no-store");
    expect(response.headers.get("Vary")).toBe("Authorization");
    expect(response.headers.has("Location")).toBe(false);
    expect(mocks.getUser).toHaveBeenCalledWith("test-session");
    expect(mocks.fetch).toHaveBeenCalledWith(expect.stringContaining("/object/authenticated/chat-images/"), expect.objectContaining({ cache: "no-store", redirect: "error", headers: { Authorization: "Bearer test-session", apikey: "test-publishable" } }));
    expect(filters).toEqual(expect.arrayContaining([
      ["eq", "conversation_id", conversationId], ["eq", "sender_id", seller],
      ["contains", "image_paths", [path]], ["is", "deleted_at", null], ["cs", "deleted_for", `{${buyer}}`],
    ]));
  });
  it("lets either live participant view a message photo", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: seller } }, error: null });
    expect((await serveChatPhoto(request())).status).toBe(200);
  });
  it("a saved endpoint stops working after the account is deleted, even with the same token", async () => {
    const saved = request();
    expect((await serveChatPhoto(saved)).status).toBe(200);
    mocks.getUser.mockResolvedValue({ data: { user: null }, error: { message: "Account deleted" } });
    expect((await serveChatPhoto(saved)).status).toBe(401);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });
  it("a copied endpoint without a session cannot fetch bytes", async () => {
    expect((await serveChatPhoto(request(path, false))).status).toBe(401);
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("rejects someone outside the conversation", async () => {
    mocks.getUser.mockResolvedValue({ data: { user: { id: "outside" } }, error: null });
    expect((await serveChatPhoto(request())).status).toBe(404);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("rejects a removed conversation before touching storage", async () => {
    conversation = null;
    expect((await serveChatPhoto(request())).status).toBe(404);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("requires a live message reference, including deletion-for-me filtering", async () => {
    const saved = request();
    expect((await serveChatPhoto(saved)).status).toBe(200);
    messages = [];
    expect((await serveChatPhoto(saved)).status).toBe(404);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
  });
  it("does not authorize another folder with a user-writable reference", async () => {
    const forged = `${conversationId}/44444444-4444-4444-8444-444444444444/photo.webp`;
    expect((await serveChatPhoto(request(forged))).status).toBe(404);
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it.each(["https://external.example/photo.webp", `${conversationId}/${seller}/../photo.webp`, `${conversationId}/${seller}/%2e%2e.webp`, `${conversationId}/${seller}/photo.svg`, `${conversationId}/${seller}/nested/photo.webp`])("rejects unsafe paths before authentication or storage: %s", async invalid => {
    expect(chatPhotoPathSchema.safeParse(invalid).success).toBe(false);
    expect((await serveChatPhoto(request(invalid))).status).toBe(404);
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("fails closed on query errors without leaking details", async () => {
    queryError = true;
    const response = await serveChatPhoto(request());
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Photo unavailable");
    expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it.each([403, 404, 500])("does not expose upstream storage errors: %s", async status => {
    mocks.fetch.mockResolvedValue(new Response("private details", { status }));
    const response = await serveChatPhoto(request());
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Photo unavailable");
  });
  it("rejects unexpected file content", async () => {
    mocks.fetch.mockResolvedValue(new Response("<script>private</script>", { headers: { "Content-Type": "text/html" } }));
    expect((await serveChatPhoto(request())).status).toBe(404);
  });
});