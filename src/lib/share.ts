export const SHARE_SITE_URL = "https://a-digital-alishbazaar.lovable.app";

export type ShareResult = "shared" | "opened" | "cancelled" | "unsupported" | "failed";

// Official API: https://docs.median.co/docs/prompt-share-dialogue
// sharePage documents url/text only, not a completion or cancellation callback.
export function medianSharePage(host: unknown): { sharePage: (data: { url: string; text: string }) => void } | null {
  const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
  if (!record(host)) return null;
  const median = host["median"];
  if (!record(median)) return null;
  const share = median["share"];
  if (!record(share) || typeof share["sharePage"] !== "function") return null;
  return share as { sharePage: (data: { url: string; text: string }) => void };
}

export function shareData(kind: "listing" | "seller", id: string, title: string, description?: string | null): ShareData {
  const summary = (description ?? "").replace(/\s+/g, " ").trim();
  return {
    title,
    text: summary.length > 180 ? `${summary.slice(0, 177)}…` : summary || title,
    url: `${SHARE_SITE_URL}/${kind}/${encodeURIComponent(id)}`,
  };
}

// Invoke synchronously from the click handler: never await work before share().
export function nativeShare(data: ShareData, nav: Partial<Pick<Navigator, "share" | "canShare">> = navigator, host: unknown = typeof window === "undefined" ? null : window): Promise<ShareResult> {
  const medianShare = medianSharePage(host);
  if (medianShare) {
    if (!data.url) return Promise.resolve("failed");
    try {
      const text = [data.title, data.text === data.title ? "" : data.text].filter(Boolean).join("\n");
      medianShare.sharePage({ url: data.url, text });
      // A bridge dispatch is not evidence that the user completed a share.
      return Promise.resolve("opened");
    } catch {
      return Promise.resolve("failed");
    }
  }
  if (typeof nav.share !== "function") return Promise.resolve("unsupported");
  try {
    if (typeof nav.canShare === "function" && !nav.canShare(data)) return Promise.resolve("unsupported");
    return nav.share(data).then(
      () => "shared" as const,
      (error: unknown) => error instanceof Error && error.name === "AbortError" ? "cancelled" as const : "failed" as const,
    );
  } catch (error) {
    return Promise.resolve(error instanceof Error && error.name === "AbortError" ? "cancelled" : "failed");
  }
}

export async function copyShareLink(url: string): Promise<void> {
  if (typeof navigator.clipboard?.writeText === "function") {
    try {
      await navigator.clipboard.writeText(url);
      return;
    } catch { /* Try the legacy clipboard only after an explicit copy click. */ }
  }
  const field = document.createElement("textarea");
  field.value = url;
  field.readOnly = true;
  field.hidden = false;
  field.setAttribute("aria-hidden", "true");
  const focused = document.activeElement;
  document.body.appendChild(field);
  try {
    field.select();
    if (!document.execCommand("copy")) throw new Error("Clipboard unavailable");
  } finally {
    field.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
}