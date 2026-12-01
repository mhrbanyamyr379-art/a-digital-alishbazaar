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
  const median = host["median"];
  if (!record(median)) return null;
  const socialLogin = median["socialLogin"];
  if (!record(socialLogin)) return null;
  const google = socialLogin["google"];
  if (!record(google) || typeof google["login"] !== "function") return null;
  return median as MedianBridge;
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