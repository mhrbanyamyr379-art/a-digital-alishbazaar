import { describe, expect, it } from "vitest";
import {
  buildChatPushPayload,
  classifyFcmFailure,
  readFcmMessageName,
} from "@/lib/push.server";

const input = {
  token: "android-device-token-that-is-long-enough",
  title: "Sami",
  body: "سلام",
  conversationId: "9e155ca0-2ebf-4e41-98ed-c717c8143492",
  messageId: "10000000-0000-4000-8000-000000000001",
};

describe("native Android push payload", () => {
  it("uses Median targetUrl and the exact existing conversation path", () => {
    const payload = buildChatPushPayload(input);
    expect(payload.message.data.targetUrl).toBe(
      "https://a-digital-alishbazaar.lovable.app/chat/9e155ca0-2ebf-4e41-98ed-c717c8143492",
    );
    expect(payload.message.data.path).toBe("/chat/9e155ca0-2ebf-4e41-98ed-c717c8143492");
    expect(payload.message.android.notification.channel_id).toBe("chat_messages");
    expect(payload.message.android.notification.tag).toBe(input.messageId);
  });

  it("targets only the server-selected device token", () => {
    const payload = buildChatPushPayload(input);
    expect(payload.message.token).toBe(input.token);
    expect(payload.message).not.toHaveProperty("topic");
    expect(payload.message).not.toHaveProperty("condition");
  });
});

describe("Firebase response handling", () => {
  it("removes only invalid registration tokens", () => {
    expect(classifyFcmFailure(404, '{"error":{"status":"UNREGISTERED"}}')).toBe("invalid-token");
    expect(classifyFcmFailure(400, "not a valid FCM registration token")).toBe("invalid-token");
  });

  it("retries temporary provider failures", () => {
    expect(classifyFcmFailure(429, "quota")).toBe("transient");
    expect(classifyFcmFailure(503, "unavailable")).toBe("transient");
  });

  it("does not retry permanent credential or payload failures", () => {
    expect(classifyFcmFailure(401, "unauthorized")).toBe("permanent");
    expect(classifyFcmFailure(400, "invalid notification payload")).toBe("permanent");
    expect(classifyFcmFailure(400, '{"error":{"status":"INVALID_ARGUMENT","message":"Invalid TTL"}}')).toBe("permanent");
    expect(classifyFcmFailure(404, "Firebase project not found")).toBe("permanent");
  });

  it("reads a successful FCM message name", () => {
    expect(readFcmMessageName('{"name":"projects/p/messages/123"}')).toBe("projects/p/messages/123");
    expect(readFcmMessageName("not-json")).toBe("");
  });
});
