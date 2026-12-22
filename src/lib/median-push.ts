import { supabase } from "@/integrations/supabase/client";

type CallbackMethod = (options: { callback: (result: unknown) => void }) => void;
type Listener = (callback: (data: unknown) => void) => string;

export interface MedianPushBridge {
  firebaseMessaging: {
    checkPermission: CallbackMethod;
    requestPermission: CallbackMethod;
    register: CallbackMethod;
    getToken: CallbackMethod;
    deleteToken: CallbackMethod;
    createChannel: (options: {
      channelId: string;
      channelName: string;
      importance: "high" | "default" | "low" | "min";
      callback: (result: unknown) => void;
    }) => void;
    enableForegroundBanners: () => void;
    notificationClicked: { addListener: Listener; removeListener?: (id: string) => void };
  };
  appResumed?: { addListener: (callback: () => void) => string };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function getMedianPushBridge(host: unknown): MedianPushBridge | null {
  if (!record(host) || !record(host["median"])) return null;
  const median = host["median"];
  const fcm = median["firebaseMessaging"];
  if (!record(fcm)) return null;
  const methods = ["checkPermission", "requestPermission", "register", "getToken", "deleteToken", "createChannel"];
  if (methods.some((name) => typeof fcm[name] !== "function")) return null;
  if (typeof fcm["enableForegroundBanners"] !== "function") return null;
  if (!record(fcm["notificationClicked"]) || typeof fcm["notificationClicked"]["addListener"] !== "function") {
    return null;
  }
  return median as unknown as MedianPushBridge;
}

function callbackResult(invoke: (callback: (result: unknown) => void) => void, timeoutMs = 20_000) {
  return new Promise<unknown>((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      callback();
    };
    const timer = setTimeout(() => finish(() => reject(new Error("Median bridge callback timed out"))), timeoutMs);
    try {
      invoke((result) => finish(() => resolve(result)));
    } catch (error) {
      finish(() => reject(error));
    }
  });
}

function tokenFrom(value: unknown): string | null {
  if (!record(value) || typeof value["token"] !== "string") return null;
  const token = value["token"].trim();
  return token.length >= 32 && token.length <= 4096 ? token : null;
}

function permissionGranted(value: unknown): boolean {
  return record(value) && value["granted"] === true;
}

function alreadyPrompted(): boolean {
  try {
    return localStorage.getItem("alish:android-push-prompted") === "1";
  } catch {
    return false;
  }
}

function markPrompted() {
  try {
    localStorage.setItem("alish:android-push-prompted", "1");
  } catch {
    // Native registration still works when device storage is unavailable.
  }
}

export type PushRegistrationStatus = "registered" | "unavailable" | "denied" | "error";

async function performMedianPushRegistration(host: unknown, requestAgain: boolean): Promise<PushRegistrationStatus> {
  const median = getMedianPushBridge(host);
  if (!median) return "unavailable";
  try {
    const fcm = median.firebaseMessaging;
    void callbackResult((callback) =>
      fcm.createChannel({
        channelId: "chat_messages",
        channelName: "پیام‌های الیش",
        importance: "high",
        callback,
      }),
    ).catch(() => {});
    void callbackResult((callback) => fcm.createChannel({
      channelId: "listing_updates",
      channelName: "آگهی‌های الیش",
      importance: "high",
      callback,
    })).catch(() => {});

    let permission = await callbackResult((callback) => fcm.checkPermission({ callback }));
    if (!permissionGranted(permission)) {
      if (alreadyPrompted() && !requestAgain) return "denied";
      markPrompted();
      permission = await callbackResult((callback) => fcm.requestPermission({ callback }));
    }
    if (!permissionGranted(permission)) return "denied";

    const registration = await callbackResult((callback) => fcm.register({ callback }));
    let token = tokenFrom(registration);
    if (!token) token = tokenFrom(await callbackResult((callback) => fcm.getToken({ callback })));
    if (!token) return "error";

    const { error } = await supabase.rpc("register_push_token", {
      _token: token,
      _platform: "android",
    });
    return error ? "error" : "registered";
  } catch {
    return "error";
  }
}

let registrationInFlight: Promise<PushRegistrationStatus> | null = null;
let unlinkInFlight = false;

export function registerMedianPushToken(host: unknown = window, requestAgain = false): Promise<PushRegistrationStatus> {
  if (unlinkInFlight) return Promise.resolve("unavailable");
  if (registrationInFlight) return registrationInFlight;
  const operation = performMedianPushRegistration(host, requestAgain);
  registrationInFlight = operation;
  void operation.finally(() => {
    if (registrationInFlight === operation) registrationInFlight = null;
  });
  return operation;
}

export async function unregisterMedianPushToken(host: unknown = window): Promise<void> {
  const median = getMedianPushBridge(host);
  if (!median) return;
  unlinkInFlight = true;
  await registrationInFlight?.catch(() => "error");
  const fcm = median.firebaseMessaging;
  try {
    const current = await callbackResult((callback) => fcm.getToken({ callback }));
    const token = tokenFrom(current);
    if (token) await supabase.rpc("unregister_push_token", { _token: token });
  } catch {
    // Logout and native token invalidation must still proceed.
  } finally {
    await callbackResult((callback) => fcm.deleteToken({ callback })).catch(() => {});
  }
}

// AuthProvider releases this guard only after the existing sign-out completes.
export function finishMedianPushSignOut() {
  unlinkInFlight = false;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CHAT_PATH = /^\/chat\/([0-9a-f-]{36})$/i;
const LISTING_PATH = /^\/listing\/([0-9a-f-]{36})$/i;

export type MedianNotificationOpen = {
  conversationId: string;
  eventId: string;
} | { listingId: string; eventId: string };

export function parseMedianNotificationOpen(payload: unknown): MedianNotificationOpen | null {
  if (!record(payload)) return null;
  let nested: Record<string, unknown> = {};
  if (typeof payload["data"] === "string") {
    try {
      const parsed = JSON.parse(payload["data"]) as unknown;
      if (record(parsed)) nested = parsed;
    } catch {
      return null;
    }
  } else if (record(payload["data"])) {
    nested = payload["data"];
  }
  const sources = [nested, payload];
  let conversationId = "";
  let messageId = "";
  let listingId = "";
  let notificationId = "";
  for (const source of sources) {
    const direct = source["conversation_id"];
    if (typeof direct === "string" && UUID.test(direct)) conversationId = direct;
    const id = source["message_id"];
    if (typeof id === "string" && UUID.test(id)) messageId = id;
    const listing = source["listing_id"];
    // Chat payloads may also carry a listing reference; chat always takes priority.
    if (typeof listing === "string" && UUID.test(listing)) listingId = listing;
    const notification = source["notification_id"];
    if (typeof notification === "string" && UUID.test(notification)) notificationId = notification;
    const path = source["path"];
    if (typeof path === "string") {
      const match = CHAT_PATH.exec(path);
      if (match?.[1] && UUID.test(match[1])) conversationId = match[1];
      const listingMatch = LISTING_PATH.exec(path);
      if (listingMatch?.[1] && UUID.test(listingMatch[1])) listingId = listingMatch[1];
    }
    const target = source["targetUrl"];
    if (typeof target === "string") {
      try {
        const match = CHAT_PATH.exec(new URL(target).pathname);
        if (match?.[1] && UUID.test(match[1])) conversationId = match[1];
        const listingMatch = LISTING_PATH.exec(new URL(target).pathname);
        if (listingMatch?.[1] && UUID.test(listingMatch[1])) listingId = listingMatch[1];
      } catch {
        // Ignore malformed native payloads; never navigate to their URLs.
      }
    }
  }
  if (conversationId) return { conversationId, eventId: messageId || conversationId };
  if (listingId) return { listingId, eventId: notificationId || listingId };
  return null;
}

export async function checkMedianPushPermission(host: unknown = window): Promise<PushRegistrationStatus> {
  const median = getMedianPushBridge(host);
  if (!median) return "unavailable";
  try {
    const permission = await callbackResult((callback) => median.firebaseMessaging.checkPermission({ callback }));
    return permissionGranted(permission) ? "registered" : "denied";
  } catch { return "error"; }
}
