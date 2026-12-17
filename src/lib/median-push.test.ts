import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

import {
  finishMedianPushSignOut,
  getMedianPushBridge,
  parseMedianNotificationOpen,
  registerMedianPushToken,
  unregisterMedianPushToken,
} from "@/lib/median-push";

const conversationId = "9e155ca0-2ebf-4e41-98ed-c717c8143492";
const messageId = "10000000-0000-4000-8000-000000000001";
const token = "native-android-token-123456789012345678901234567890";

function fakeBridge(overrides: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const fcm = {
    checkPermission: ({ callback }: { callback: (value: unknown) => void }) => callback({ granted: true }),
    requestPermission: ({ callback }: { callback: (value: unknown) => void }) => callback({ granted: true }),
    register: ({ callback }: { callback: (value: unknown) => void }) => {
      calls.push("register");
      callback({ token });
    },
    getToken: ({ callback }: { callback: (value: unknown) => void }) => callback({ token }),
    deleteToken: ({ callback }: { callback: (value: unknown) => void }) => {
      calls.push("deleteToken");
      callback({ success: true });
    },
    createChannel: ({ callback }: { callback: (value: unknown) => void }) => callback({ success: true }),
    enableForegroundBanners: () => {},
    notificationClicked: { addListener: () => "listener" },
    ...overrides,
  };
  return { host: { median: { firebaseMessaging: fcm } }, calls };
}

beforeEach(() => {
  finishMedianPushSignOut();
  rpc.mockReset();
  rpc.mockResolvedValue({ error: null });
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
});

describe("Median FCM bridge", () => {
  it("does not fall back to browser or Web Push APIs", () => {
    expect(getMedianPushBridge({})).toBeNull();
    expect(getMedianPushBridge({ median: {} })).toBeNull();
  });

  it("registers the real native token through the secure RPC without a user ID", async () => {
    const { host, calls } = fakeBridge();
    await expect(registerMedianPushToken(host)).resolves.toBe("registered");
    expect(calls).toContain("register");
    expect(rpc).toHaveBeenCalledWith("register_push_token", { _token: token, _platform: "android" });
  });

  it("unlinks the stored token before invalidating the native token on logout", async () => {
    const { host, calls } = fakeBridge();
    await unregisterMedianPushToken(host);
    expect(rpc).toHaveBeenCalledWith("unregister_push_token", { _token: token });
    expect(calls).toEqual(["deleteToken"]);
  });

  it("waits for an in-flight registration so logout cannot resurrect the token", async () => {
    let finishRegistration: (() => void) | undefined;
    const { host, calls } = fakeBridge({
      register: ({ callback }: { callback: (value: unknown) => void }) => {
        finishRegistration = () => callback({ token });
      },
    });
    const registration = registerMedianPushToken(host);
    await vi.waitFor(() => expect(finishRegistration).toBeTypeOf("function"));
    const unregistration = unregisterMedianPushToken(host);
    await Promise.resolve();
    expect(calls).not.toContain("deleteToken");
    finishRegistration!();
    await expect(registration).resolves.toBe("registered");
    await unregistration;
    expect(rpc.mock.calls.map(([name]) => name)).toEqual([
      "register_push_token",
      "unregister_push_token",
    ]);
    expect(calls).toContain("deleteToken");
  });
});

describe("Median notification open payload", () => {
  it("reads the documented nested data payload", () => {
    expect(
      parseMedianNotificationOpen({ data: { conversation_id: conversationId, message_id: messageId } }),
    ).toEqual({ conversationId, eventId: messageId });
  });

  it("reads targetUrl for warm or cold notification opens", () => {
    expect(
      parseMedianNotificationOpen({
        data: { targetUrl: `https://a-digital-alishbazaar.lovable.app/chat/${conversationId}` },
      }),
    ).toEqual({ conversationId, eventId: conversationId });
  });

  it("accepts a JSON-encoded data payload", () => {
    expect(parseMedianNotificationOpen({ data: JSON.stringify({ path: `/chat/${conversationId}` }) })).toEqual({
      conversationId,
      eventId: conversationId,
    });
  });

  it("rejects missing, malformed, or non-conversation destinations", () => {
    expect(parseMedianNotificationOpen(null)).toBeNull();
    expect(parseMedianNotificationOpen({ data: { targetUrl: "https://example.com/chat/not-a-uuid" } })).toBeNull();
    expect(parseMedianNotificationOpen({ data: { path: "/listing/123" } })).toBeNull();
  });
});
