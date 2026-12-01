import { afterEach, describe, expect, it, vi } from "vitest";
import { getMedianBridge, parseMedianGoogleResponse, requestMedianGoogleToken } from "./median-google";

afterEach(() => vi.useRealTimers());

describe("Median official Google callback API", () => {
  it("uses web fallback for browsers or incomplete bridges", () => {
    for (const host of [undefined, {}, { median: {} }, { median: { socialLogin: { google: { login: true } } } }]) {
      expect(getMedianBridge(host)).toBeNull();
    }
  });
  it("calls exactly login({ callback }) and keeps its receiver", async () => {
    const google = { login: vi.fn(function (this: unknown, { callback }: { callback: (r: unknown) => void }) {
      expect(this).toBe(google);
      callback({ type: "google", idToken: "native-test-token" });
    }) };
    const median = getMedianBridge({ median: { socialLogin: { google } } });
    if (!median) throw new Error("Expected native bridge");
    expect(await requestMedianGoogleToken(median)).toEqual({ status: "success", idToken: "native-test-token" });
    expect(google.login).toHaveBeenCalledWith({ callback: expect.any(Function) });
  });
  it("handles explicitly described cancellation via the documented error field", () => {
    expect(parseMedianGoogleResponse({ type: "google", error: "User cancelled login" })).toEqual({ status: "cancelled" });
  });
  it("does not assume undocumented cancellation fields or missing tokens mean cancellation", () => {
    for (const response of [null, {}, { type: "google", canceled: true }, { type: "google", idToken: " " }, { type: "apple", idToken: "token" }]) {
      expect(parseMedianGoogleResponse(response)).toEqual({ status: "error" });
    }
  });
  it("treats configuration errors as failures even if a token is also present", () => {
    expect(parseMedianGoogleResponse({ type: "google", error: "10", idToken: "token" })).toEqual({ status: "error" });
  });
  it("handles synchronous bridge exceptions", async () => {
    expect(await requestMedianGoogleToken({ socialLogin: { google: { login: () => { throw new Error("Bridge unavailable"); } } } })).toEqual({ status: "error" });
  });
  it("ignores duplicate callbacks", async () => {
    expect(await requestMedianGoogleToken({ socialLogin: { google: { login: ({ callback }) => {
      callback({ type: "google", idToken: "first" });
      callback({ type: "google", idToken: "second" });
    } } } })).toEqual({ status: "success", idToken: "first" });
  });
  it("times out and ignores late callbacks", async () => {
    vi.useFakeTimers();
    let callback: ((r: unknown) => void) | undefined;
    const pending = requestMedianGoogleToken({ socialLogin: { google: { login: (opts) => { callback = opts.callback; } } } });
    await vi.advanceTimersByTimeAsync(120_000);
    callback?.({ type: "google", idToken: "late" });
    expect(await pending).toEqual({ status: "error" });
    expect(vi.getTimerCount()).toBe(0);
  });
});