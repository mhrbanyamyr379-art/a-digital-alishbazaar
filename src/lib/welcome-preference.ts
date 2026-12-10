// A device-only presentation preference, not account or marketplace data.
export const WELCOME_DISMISSED_KEY = "alish:welcome-dismissed:v1";

export function shouldShowWelcome(storage: Pick<Storage, "getItem">): boolean {
  try {
    return storage.getItem(WELCOME_DISMISSED_KEY) !== "1";
  } catch {
    return true;
  }
}

export function dismissWelcome(storage: Pick<Storage, "setItem">): void {
  try {
    storage.setItem(WELCOME_DISMISSED_KEY, "1");
  } catch {
    // The screen still closes when device storage is unavailable.
  }
}