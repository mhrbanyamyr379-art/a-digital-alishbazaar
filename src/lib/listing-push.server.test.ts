import { afterEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildListingPushPayload, dispatchListingPush, listingPushEligible } from "./listing-push.server";

const now = Date.parse("2026-12-22T14:00:00Z");
const owner = "10000000-0000-4000-8000-000000000001";
const listingId = "10000000-0000-4000-8000-000000000002";
const notificationId = "10000000-0000-4000-8000-000000000003";
const eligible = { type: "listing_active", recipientId: owner, sellerId: owner, status: "active", expiresAt: new Date(now + 365 * 86_400_000).toISOString(), createdAt: new Date(now).toISOString() };
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

describe("owner listing push rules", () => {
  it("sends status updates only to the current owner", () => {
    expect(listingPushEligible(eligible, now)).toBe(true);
    expect(listingPushEligible({ ...eligible, recipientId: "other" }, now)).toBe(false);
  });
  it("does not replay obsolete or unsupported events", () => {
    expect(listingPushEligible({ ...eligible, status: "sold" }, now)).toBe(false);
    expect(listingPushEligible({ ...eligible, type: "message" }, now)).toBe(false);
    expect(listingPushEligible({ ...eligible, createdAt: new Date(now - 86_400_001).toISOString() }, now)).toBe(false);
  });
  it("warns only for a live ad with less than three days remaining", () => {
    const expiring = { ...eligible, type: "listing_expiring", expiresAt: new Date(now + 2 * 86_400_000).toISOString() };
    expect(listingPushEligible(expiring, now)).toBe(true);
    expect(listingPushEligible({ ...expiring, expiresAt: eligible.expiresAt }, now)).toBe(false);
    expect(listingPushEligible({ ...expiring, expiresAt: new Date(now).toISOString() }, now)).toBe(false);
    expect(listingPushEligible({ ...expiring, status: "draft" }, now)).toBe(false);
  });
  it("keeps renewed and expired events consistent with the current ad", () => {
    expect(listingPushEligible({ ...eligible, type: "listing_renewed" }, now)).toBe(true);
    expect(listingPushEligible({ ...eligible, type: "listing_renewed", expiresAt: null }, now)).toBe(false);
    expect(listingPushEligible({ ...eligible, type: "listing_expired", status: "expired" }, now)).toBe(true);
    expect(listingPushEligible({ ...eligible, type: "listing_expired" }, now)).toBe(false);
  });
  it("targets the ad and uses a separate channel without exposing rejection reasons", () => {
    const result = buildListingPushPayload({ token: "device", title: "کتاب", type: "listing_rejected", listingId, notificationId });
    expect(result.message.data.path).toBe(`/listing/${listingId}`);
    expect(result.message.data.targetUrl).toBe(`https://a-digital-alishbazaar.lovable.app/listing/${listingId}`);
    expect(result.message.android.notification.channel_id).toBe("listing_updates");
    expect(result.message.android.notification.tag).toBe(notificationId);
    expect(result.message.notification.body).toContain("داخل الیش");
  });
});

function fakeAdmin(options: { read?: boolean; seller?: string; delivered?: string[] } = {}) {
  const row = { id: notificationId, notification_id: notificationId, listing_id: listingId, recipient_id: owner, attempts: 1, delivered_tokens: options.delivered ?? [] };
  const rpc = vi.fn(async (name: string) => ({ data: name === "claim_listing_push" ? [row] : null, error: null }));
  const from = vi.fn((table: string) => {
    const result = table === "notifications" ? { id: notificationId, user_id: owner, listing_id: listingId, type: eligible.type, created_at: eligible.createdAt, read_at: options.read ? eligible.createdAt : null }
      : table === "listings" ? { id: listingId, seller_id: options.seller ?? owner, title: "کتاب", status: "active", expires_at: eligible.expiresAt }
      : [{ token: "device" }];
    const builder: Record<string, unknown> = {};
    for (const method of ["select", "eq", "order", "limit", "not"]) builder[method] = vi.fn(() => builder);
    builder["maybeSingle"] = () => Promise.resolve({ data: result, error: null });
    builder["then"] = (resolve: (value: unknown) => unknown) => Promise.resolve({ data: result, error: null }).then(resolve);
    return builder;
  });
  return { client: { rpc, from } as unknown as SupabaseClient<Database>, rpc };
}

describe("listing push dispatcher", () => {
  function prepare() {
    vi.useFakeTimers(); vi.setSystemTime(now);
    vi.stubEnv("LOVABLE_API_KEY", "test"); vi.stubEnv("FIREBASE_MESSAGING_API_KEY", "test");
    const send = vi.fn().mockResolvedValue(new Response('{"name":"accepted"}', { status: 200 }));
    vi.stubGlobal("fetch", send); return send;
  }
  it("acknowledges accepted devices before settling delivery", async () => {
    const send = prepare(); const { client, rpc } = fakeAdmin();
    expect(await dispatchListingPush(client, "worker")).toMatchObject({ sent: 1 });
    expect(send).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls.map(([name]) => name)).toEqual(["notify_expiring_listings", "claim_listing_push", "record_listing_push_delivery", "settle_listing_push"]);
  });
  it("does not send read notifications or ads now owned by someone else", async () => {
    const send = prepare();
    expect(await dispatchListingPush(fakeAdmin({ read: true }).client, "worker")).toMatchObject({ failed: 1 });
    expect(await dispatchListingPush(fakeAdmin({ seller: "other" }).client, "worker")).toMatchObject({ failed: 1 });
    expect(send).not.toHaveBeenCalled();
  });
  it("retries temporary failures without acknowledging them", async () => {
    const send = prepare(); send.mockResolvedValue(new Response("unavailable", { status: 503 }));
    const { client, rpc } = fakeAdmin();
    expect(await dispatchListingPush(client, "worker")).toMatchObject({ retry: 1 });
    expect(rpc.mock.calls.map(([name]) => name)).not.toContain("record_listing_push_delivery");
  });
  it("removes an unregistered token instead of retrying it", async () => {
    const send = prepare(); send.mockResolvedValue(new Response('{"error":{"status":"UNREGISTERED"}}', { status: 404 }));
    const { client, rpc } = fakeAdmin();
    expect(await dispatchListingPush(client, "worker")).toMatchObject({ failed: 1 });
    expect(rpc.mock.calls.map(([name]) => name)).toContain("remove_push_token");
  });
});