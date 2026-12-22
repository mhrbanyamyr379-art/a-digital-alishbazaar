import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { SITE_URL } from "@/lib/seo";
import { classifyFcmFailure } from "@/lib/push.server";

type AdminClient = SupabaseClient<Database>;
type Row = Database["public"]["Tables"]["listing_push_outbox"]["Row"];
const bodies: Record<string, string> = {
  listing_active: "آگهی شما فعال شد.", listing_sold: "آگهی شما فروخته‌شده ثبت شد.",
  listing_expired: "اعتبار آگهی شما پایان یافت.", listing_expiring: "کمتر از سه روز تا پایان اعتبار آگهی شما مانده است.",
  listing_renewed: "اعتبار آگهی شما تمدید شد.", listing_rejected: "آگهی شما رد شد؛ جزئیات را داخل الیش ببینید.",
  listing_suspended: "آگهی شما غیرفعال شد؛ جزئیات را داخل الیش ببینید.",
};

export function listingPushEligible(input: { type: string; recipientId: string; sellerId: string; status: string; expiresAt: string | null; createdAt: string }, now = Date.now()) {
  if (input.recipientId !== input.sellerId || !bodies[input.type]) return false;
  const age = now - Date.parse(input.createdAt);
  if (!Number.isFinite(age) || age < 0 || age > 86_400_000) return false;
  const expiry = input.expiresAt ? Date.parse(input.expiresAt) : NaN;
  if (input.type === "listing_expiring") return input.status === "active" && expiry > now && expiry < now + 3 * 86_400_000;
  if (input.type === "listing_renewed") return input.status === "active" && expiry > now;
  if (input.type === "listing_expired") return input.status === "expired" || (input.status === "active" && expiry <= now);
  return input.status === input.type.slice("listing_".length);
}

export function buildListingPushPayload(input: { token: string; title: string; type: string; listingId: string; notificationId: string }) {
  const path = `/listing/${input.listingId}`;
  return { message: {
    token: input.token,
    notification: { title: input.title.slice(0, 120) || "آگهی شما در الیش", body: bodies[input.type] || "وضعیت آگهی شما تغییر کرد." },
    data: { listing_id: input.listingId, notification_id: input.notificationId, path, targetUrl: `${SITE_URL}${path}` },
    android: { priority: "HIGH", ttl: "86400s", notification: { channel_id: "listing_updates", sound: "default", tag: input.notificationId } },
  } };
}

async function settle(admin: AdminClient, row: Row, worker: string, outcome: "sent" | "retry" | "failed", error = "") {
  const result = await admin.rpc("settle_listing_push", {
    _id: row.id, _worker: worker, _outcome: outcome, _error: error.slice(0, 500),
    _retry_after: Math.min(300, 5 * 2 ** Math.max(0, row.attempts - 1)),
  });
  if (result.error) throw new Error("Could not settle listing delivery");
  return outcome;
}

async function processRow(admin: AdminClient, row: Row, worker: string) {
  const [{ data: notification, error: notificationError }, { data: listing, error: listingError }] = await Promise.all([
    admin.from("notifications").select("id,user_id,type,listing_id,created_at,read_at").eq("id", row.notification_id).maybeSingle(),
    admin.from("listings").select("id,seller_id,title,status,expires_at").eq("id", row.listing_id).maybeSingle(),
  ]);
  if (notificationError || listingError) return settle(admin, row, worker, "retry", "Source lookup failed");
  if (!notification || !listing || notification.read_at || notification.user_id !== row.recipient_id || notification.listing_id !== row.listing_id || !listingPushEligible({
    type: notification.type, recipientId: row.recipient_id, sellerId: listing.seller_id,
    status: listing.status, expiresAt: listing.expires_at, createdAt: notification.created_at,
  })) return settle(admin, row, worker, "failed", "Notification no longer eligible");

  // Read a bounded device batch, excluding durable acknowledgements. No device is
  // silently skipped when an account has more than one batch of registered phones.
  let query = admin.from("user_push_tokens").select("token").eq("user_id", row.recipient_id).eq("platform", "android").order("id").limit(11);
  if (row.delivered_tokens.length) query = query.not("token", "in", `(${row.delivered_tokens.map((token) => JSON.stringify(token)).join(",")})`);
  const { data: devices, error: deviceError } = await query;
  if (deviceError) return settle(admin, row, worker, "retry", "Device lookup failed");
  if (!devices?.length) return settle(admin, row, worker, row.delivered_tokens.length ? "sent" : "failed", "No registered Android devices");
  const key = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["FIREBASE_MESSAGING_API_KEY"];
  if (!key || !connectionKey) return settle(admin, row, worker, "retry", "Notification service is not configured");
  let retry = devices.length > 10;
  let accepted = row.delivered_tokens.length > 0;
  let permanent = false;
  for (const device of devices.slice(0, 10)) {
    try {
      const response = await fetch("https://connector-gateway.lovable.dev/firebase_messaging/v1/projects/_/messages:send", {
        method: "POST", headers: { Authorization: `Bearer ${key}`, "X-Connection-Api-Key": connectionKey, "Content-Type": "application/json" },
        body: JSON.stringify(buildListingPushPayload({ token: device.token, title: listing.title, type: notification.type, listingId: row.listing_id, notificationId: row.notification_id })),
        signal: AbortSignal.timeout(4000),
      });
      const body = await response.text();
      if (response.ok) {
        accepted = true;
        const result = await admin.rpc("record_listing_push_delivery", { _id: row.id, _worker: worker, _token: device.token });
        if (result.error) retry = true;
      } else {
        const failure = classifyFcmFailure(response.status, body);
        if (failure === "invalid-token") {
          const result = await admin.rpc("remove_push_token", { _token: device.token });
          if (result.error) retry = true;
        } else {
          // Do not log the provider's body: it may echo a private device token.
          console.error(`Listing push provider HTTP ${response.status}`);
          if (failure === "transient") retry = true;
          else permanent = true;
        }
      }
    } catch { retry = true; }
  }
  if (permanent) return settle(admin, row, worker, "failed", "Provider rejected delivery");
  if (retry) return settle(admin, row, worker, "retry", "Delivery requires another attempt");
  return settle(admin, row, worker, accepted ? "sent" : "failed", accepted ? "" : "No valid Android devices");
}

export async function dispatchListingPush(admin: AdminClient, worker: string, limit = 3) {
  // Reuse the existing deduplicated three-day reminder creator, without changing
  // its notification body or touching the original externally scheduled route.
  const reminders = await admin.rpc("notify_expiring_listings");
  if (reminders.error) console.error("Could not prepare listing-expiry reminders");
  const { data, error } = await admin.rpc("claim_listing_push", { _worker: worker, _limit: limit });
  if (error) throw new Error("Could not claim listing notifications");
  const summary = { claimed: data.length, sent: 0, retry: 0, failed: 0 };
  for (const row of data) {
    try { summary[await processRow(admin, row, worker)] += 1; }
    catch { await settle(admin, row, worker, "retry", "Delivery interrupted"); summary.retry += 1; }
  }
  return summary;
}