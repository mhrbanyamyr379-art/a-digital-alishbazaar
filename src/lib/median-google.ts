// Official callback contract: https://docs.median.co/docs/social-login-javascript-callbacks
type MedianGoogle = { login: (options: { callback: (response: unknown) => void }) => void };
type MedianBridge = { socialLogin: { google: MedianGoogle } };

export type NativeGoogleResult =
  | { status: "success"; idToken: string }
  | { status: "cancelled" }
  | { status: "error" };

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function getMedianBridge(host: unknown): MedianBridge | null {
  if (!record(host)) return null;
  const median = host["median"] ?? host["gonative"];
  if (!record(median)) return null;
  const socialLogin = median["socialLogin"];
  if (!record(socialLogin)) return null;
  const google = socialLogin["google"];
  if (!record(google) || typeof google["login"] !== "function") return null;
  return median as MedianBridge;
}

// Native app identity is independent of bridge readiness. Never send a known
// app into embedded web OAuth merely because its library is still initializing.
export function isMedianApp(host: unknown, userAgent: string): boolean {
  return /\b(?:Median|GoNative)(?:Android|IOS)\//i.test(userAgent)
    || /\b(?:median|gonative)\b/i.test(userAgent)
    || (record(host) && (record(host["median"]) || record(host["gonative"])));
}

export function waitForMedianGoogleBridge(host: unknown, signal: AbortSignal): Promise<MedianBridge | null> {
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = Date.now() + 5000;
    const finish = (bridge: MedianBridge | null) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      resolve(bridge);
    };
    const abort = () => finish(null);
    const check = () => {
      if (signal.aborted) return finish(null);
      const bridge = getMedianBridge(host);
      if (bridge || Date.now() >= deadline) return finish(bridge);
      timer = setTimeout(check, 100);
    };
    signal.addEventListener("abort", abort, { once: true });
    check();
  });
}

export function parseMedianGoogleResponse(response: unknown): NativeGoogleResult {
  if (!record(response) || response["type"] !== "google") return { status: "error" };
  // Median documents only type, idToken and error for Google. No invented
  // cancelled/canceled/status fields; missing tokens are NOT assumed cancellation.
  const error = response["error"];
  if (typeof error === "string" && error.length > 0) {
    // Only an explicitly described cancellation is silent. Opaque SDK error
    // codes remain errors; the docs don't guarantee a cancellation code.
    return { status: /\bcancel(?:led|ed|lation)?\b/i.test(error) ? "cancelled" : "error" };
  }
  const idToken = response["idToken"];
  if (typeof idToken !== "string" || idToken.trim().length === 0) return { status: "error" };
  return { status: "success", idToken };
}

export function requestMedianGoogleToken(median: MedianBridge): Promise<NativeGoogleResult> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: NativeGoogleResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    // A broken/missing callback must not leave the sign-in button busy forever.
    const timer = setTimeout(() => finish({ status: "error" }), 120_000);
    const callback = (response: unknown) => finish(parseMedianGoogleResponse(response));
    try {
      median.socialLogin.google.login({ callback });
    } catch {
      finish({ status: "error" });
    }
  });
}