import { describe, expect, it, vi } from "vitest";
import { dismissWelcome, shouldShowWelcome, WELCOME_DISMISSED_KEY } from "./welcome-preference";

describe("first-visit welcome preference", () => {
  it("shows on the first visit", () => {
    expect(shouldShowWelcome({ getItem: () => null })).toBe(true);
  });
  it("does not repeat after the visitor enters", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    dismissWelcome(storage);
    expect(values.get(WELCOME_DISMISSED_KEY)).toBe("1");
    expect(shouldShowWelcome(storage)).toBe(false);
  });
  it("still shows when reading device preferences is blocked", () => {
    expect(shouldShowWelcome({ getItem: () => { throw new Error("blocked"); } })).toBe(true);
  });
  it("does not prevent entry when saving device preferences is blocked", () => {
    const setItem = vi.fn(() => { throw new Error("blocked"); });
    expect(() => dismissWelcome({ setItem })).not.toThrow();
    expect(setItem).toHaveBeenCalledWith(WELCOME_DISMISSED_KEY, "1");
  });
});