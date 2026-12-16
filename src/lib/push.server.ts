import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { SITE_URL } from "@/lib/seo";

type AdminClient = SupabaseClient<Database>;
type OutboxRow = Database["public"]["Tables"]["push_outbox"]["Row"];

export type FcmFailureKind = "invalid-token" | "transient" | "permanent";

export interface ChatPushPayloadInput {
  token: string;
  title: string;
  body: string;
  conversationId: string;
  messageId: string;
}

export function buildChatPushPayload(input: ChatPushPayloadInput) {
  const path = `/chat/${input.conversationId}`;
  return {
    message: {
      token: input.token,
      notification: { title: input.title, body: input.body },
      data: {
        conversation_id: input.conversationId,
        message_id: input.messageId,
        path,
        targetUrl: `${SITE_URL}${path}`,
      },
      android: {
        priority: "HIGH",
        notification: {
          channel_id: "chat_messages",
          sound: "default",
          tag: input.messageId,
        },
      },
    },
  };
}

export function classifyFcmFailure(status: number, body: string): FcmFailureKind {
  if (
    status === 404 ||
    ((status === 400 || status === 404) &&
      (/UNREGISTERED|INVALID_ARGUMENT/i.test(body) || /not a valid FCM registration token/i.test(body)))
  ) {
    return "invalid-token";
  }
  if (status === 408 || status === 429 || status >= 500) return "transient";
  return "permanent";
}

export function readFcmMessageName(body: string): string {
  try {
    const parsed = JSON.parse(body) as { name?: unknown };
    return typeof parsed.name === "string" ? parsed.name.slice(0, 500) : "";
  } catch {
    return "";
  }
}

function required(value: string | undefined, name: string): string {
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

async function settle(
  admin: AdminClient,
  id: string,
  worker: string,
  outcome: "sent" | "retry" | "failed",
  error?: string,
  retryAfter?: number,
) {
  const { error: settleError } = await admin.rpc("settle_push_outbox", {
    _id: id,
    _worker: worker,
    _outcome: outcome,
    _error: error?.slice(0, 500),
    _retry_after: retryAfter ?? 30,
  });
  if (settleError) console.error("Could not settle push outbox row", settleError.message);
}

async function processOutboxRow(admin: AdminClient, row: OutboxRow, worker: string) {
  const [{ data: message, error: messageError }, { data: conversation, error: conversationError }] =
    await Promise.all([
      admin
        .from("messages")
        .select("id,conversation_id,sender_id,deleted_at")
        .eq("id", row.message_id)
        .maybeSingle(),
      admin
        .from("conversations")
        .select("id,buyer_id,seller_id")
        .eq("id", row.conversation_id)
        .maybeSingle(),
    ]);
  if (messageError || conversationError) {
    await settle(admin, row.id, worker, "retry", "Trusted message lookup failed", 30);
    return "retry" as const;
  }

  const expectedRecipient =
    conversation && message && conversation.buyer_id === message.sender_id
      ? conversation.seller_id
      : conversation && message && conversation.seller_id === message.sender_id
        ? conversation.buyer_id
        : null;
  const valid =
    !!message &&
    !!conversation &&
    !message.deleted_at &&
    message.conversation_id === row.conversation_id &&
    message.sender_id === row.sender_id &&
    expectedRecipient === row.recipient_id;
  if (!valid) {
    await settle(admin, row.id, worker, "failed", "Message or conversation participant validation failed");
    return "failed" as const;
  }

  const [{ data: sender }, { data: tokenRows, error: tokenError }] = await Promise.all([
    admin.from("profiles").select("display_name").eq("id", row.sender_id).maybeSingle(),
    admin
      .from("user_push_tokens")
      .select("token")
      .eq("user_id", row.recipient_id)
      .eq("platform", "android"),
  ]);
  if (tokenError) {
    await settle(admin, row.id, worker, "retry", "Device token lookup failed", 30);
    return "retry" as const;
  }

  const delivered = new Set(row.delivered_tokens);
  const tokens = (tokenRows ?? []).map((entry) => entry.token).filter((token) => !delivered.has(token));
  if (tokens.length === 0) {
    const hadDelivery = delivered.size > 0;
    await settle(
      admin,
      row.id,
      worker,
      hadDelivery ? "sent" : "failed",
      hadDelivery ? undefined : "No registered Android device tokens",
    );
    return hadDelivery ? ("sent" as const) : ("failed" as const);
  }

  const lovableKey = required(process.env["LOVABLE_API_KEY"], "LOVABLE_API_KEY");
  const connectionKey = required(process.env["FIREBASE_MESSAGING_API_KEY"], "FIREBASE_MESSAGING_API_KEY");
  let transientError = "";
  let permanentError = "";

  for (const token of tokens) {
    try {
      const response = await fetch(
        "https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${lovableKey}`,
            "X-Connection-Api-Key": connectionKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            buildChatPushPayload({
              token,
              title: sender?.display_name?.trim() || "پیام جدید در الیش",
              body: row.preview.trim() || "پیام جدید",
              conversationId: row.conversation_id,
              messageId: row.message_id,
            }),
          ),
          signal: AbortSignal.timeout(4000),
        },
      );
      const responseBody = await response.text();
      if (response.ok) {
        const { error } = await admin.rpc("record_push_delivery", {
          _id: row.id,
          _worker: worker,
          _token: token,
          _fcm_message_id: readFcmMessageName(responseBody),
        });
        if (error) {
          // FCM has accepted this device. Do not resend it in this worker pass;
          // an expired lease can recover it if the durable acknowledgement failed.
          transientError = "Could not acknowledge accepted Firebase delivery";
        }
        continue;
      }

      const failure = classifyFcmFailure(response.status, responseBody);
      if (failure === "invalid-token") {
        const { error } = await admin.rpc("remove_push_token", { _token: token });
        if (error) transientError = "Could not remove an invalid device token";
        continue;
      }
      if (failure === "transient") {
        transientError = `Firebase HTTP ${response.status}: ${responseBody.slice(0, 350)}`;
      } else {
        permanentError = `Firebase HTTP ${response.status}: ${responseBody.slice(0, 350)}`;
      }
    } catch (error) {
      transientError = error instanceof Error ? error.message : "Firebase request failed";
    }
  }

  if (permanentError) {
    await settle(admin, row.id, worker, "failed", permanentError);
    return "failed" as const;
  }
  if (transientError) {
    const retryAfter = Math.min(300, 5 * 2 ** Math.max(0, row.attempts - 1));
    await settle(admin, row.id, worker, "retry", transientError, retryAfter);
    return "retry" as const;
  }
  await settle(admin, row.id, worker, "sent");
  return "sent" as const;
}

export async function dispatchPushOutbox(admin: AdminClient, worker: string, limit = 3) {
  const { data: rows, error } = await admin.rpc("claim_push_outbox", {
    _worker: worker,
    _limit: limit,
  });
  if (error) throw new Error(`Could not claim push outbox rows: ${error.message}`);

  const summary = { claimed: rows.length, sent: 0, retry: 0, failed: 0 };
  for (const row of rows) {
    try {
      summary[await processOutboxRow(admin, row, worker)] += 1;
    } catch (error) {
      await settle(
        admin,
        row.id,
        worker,
        "retry",
        error instanceof Error ? error.message : "Unexpected dispatcher failure",
        30,
      );
      summary.retry += 1;
    }
  }
  return summary;
}
