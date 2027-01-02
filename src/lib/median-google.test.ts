import { afterEach, describe, expect, it, vi } from "vitest";
import { getMedianBridge, isMedianApp, waitForMedianGoogleBridge, parseMedianGoogleResponse, requestMedianGoogleToken } from "./median-google";

afterEach(() => vi.useRealTimers());

describe("Median official Google callback API", () => {
  it("recognizes native identity before its library exists, without treating Chrome as native", () => {
    expect(isMedianApp({}, "Mozilla/5.0 Android Chrome/131.0 MedianAndroid/1.0 median")).toBe(true);
    expect(isMedianApp({}, "GoNativeIOS/1.0 gonative")).toBe(true);
    expect(isMedianApp({ median: {} }, "custom agent")).toBe(true);
    expect(isMedianApp({}, "Mozilla/5.0 Android Chrome/131.0 Safari/537.36")).toBe(false);
  });
  it("waits for a delayed native library on the first attempt", async () => {
    vi.useFakeTimers();
    const host: { median?: unknown } = {};
    const bridge = { socialLogin: { google: { login: vi.fn() } } };
    const pending = waitForMedianGoogleBridge(host, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(700);
    host.median = bridge;
    await vi.advanceTimersByTimeAsync(100);
    expect(await pending).toBe(bridge);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("bounds missing-plugin waiting and permits a subsequent attempt", async () => {
    vi.useFakeTimers();
    const host: { median: unknown } = { median: {} };
    const pending = waitForMedianGoogleBridge(host, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await pending).toBeNull();
    host.median = { socialLogin: { google: { login: vi.fn() } } };
    expect(await waitForMedianGoogleBridge(host, new AbortController().signal)).toBe(host.median);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("cancels bridge waiting when the user leaves the sign-in page", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const pending = waitForMedianGoogleBridge({}, controller.signal);
    controller.abort();
    expect(await pending).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
  it("supports the documented legacy native namespace", () => {
    const bridge = { socialLogin: { google: { login: vi.fn() } } };
    expect(getMedianBridge({ gonative: bridge })).toBe(bridge);
  });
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