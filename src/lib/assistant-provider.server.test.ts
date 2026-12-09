import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APICallError, type UIMessage } from "ai";
import { assistantResponse, gatewayInput, shouldFallbackFromGemini } from "./assistant-provider.server";

const gateway = vi.hoisted(() => ({ call: vi.fn() }));
vi.mock("@lovable.dev/ai-gateway", () => ({ streamResponse: gateway.call }));

const filters = { query: "Corolla", category: "vehicles", subcategory: null, province: "kabul", city: null, condition: null, currency: null, maxPrice: null, minPrice: null, sort: null };
const messages: UIMessage[] = [{ id: "user-1", role: "user", parts: [{ type: "text", text: "Find a Corolla in Kabul" }] }];
const searchListings = vi.fn(async () => ({ count: 1, listings: [{ id: "listing-test", title: "Corolla", price: 1000 }] }));
const fetchMock = vi.fn();
const options = () => ({ messages, system: "Reply in Dari, Pashto or English. Use real listing searches.", signal: new AbortController().signal, geminiKey: "test-only-not-a-real-key", searchListings });

function googleFrame(parts: unknown[], finishReason?: string) {
  return `data: ${JSON.stringify({ candidates: [{ content: { role: "model", parts }, ...(finishReason ? { finishReason } : {}) }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 } })}\n\n`;
}
function googleText(text: string) {
  return new Response(googleFrame([{ text }], "STOP"), { headers: { "content-type": "text/event-stream" } });
}
function apiError(status: number, reason?: string) {
  return new APICallError({ message: "Provider failed", url: "https://example.invalid", requestBodyValues: {}, statusCode: status,
    responseBody: JSON.stringify({ error: { message: "Provider failed", details: reason ? [{ reason }] : [] } }) });
}
function googleError(status: number, reason?: string) {
  return Response.json({ error: { code: status, message: "Provider failed", status: status === 429 ? "RESOURCE_EXHAUSTED" : "UNKNOWN", details: reason ? [{ reason }] : [] } }, { status });
}
function gatewayStream(text: string, output: unknown[] = []) {
  return {
    runId: "test-run",
    async *[Symbol.asyncIterator]() {
      if (text) yield { type: "response.output_text.delta", item_id: "answer", content_index: 0, delta: text };
      yield { type: "response.completed", response: { output } };
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  gateway.call.mockResolvedValue(gatewayStream("Gateway answer"));
});
afterEach(() => vi.unstubAllGlobals());

describe("Gemini-first assistant", () => {
  it.each(["English answer", "پاسخ دری", "پښتو ځواب"])("uses successful Gemini without Gateway: %s", async (text) => {
    fetchMock.mockResolvedValueOnce(googleText(text));
    const response = assistantResponse(options());
    const body = await response.text();
    expect(body).toContain(text);
    expect(body).not.toContain('"type":"error"');
    expect(gateway.call).not.toHaveBeenCalled();
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("gemini-3.5-flash-lite");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it.each([undefined, "", "   "])("goes directly to Gateway for a missing key (%s)", async (geminiKey) => {
    const body = await assistantResponse({ ...options(), geminiKey }).text();
    expect(body).toContain("Gateway answer");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(gateway.call).toHaveBeenCalledTimes(1);
  });

  it.each([[429, undefined], [401, undefined], [400, "API_KEY_INVALID"], [403, "API_KEY_SERVICE_BLOCKED"], [408, undefined], [500, undefined], [502, undefined], [503, undefined], [504, undefined]])("falls back once for HTTP %s / %s", async (status, reason) => {
    fetchMock.mockResolvedValueOnce(googleError(Number(status), reason));
    const body = await assistantResponse(options()).text();
    expect(body).toContain("Gateway answer");
    expect(body).not.toContain('"type":"error"');
    expect(gateway.call).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("discards a partial Gemini response if a network error arrives later", async () => {
    const encoder = new TextEncoder();
    fetchMock.mockResolvedValueOnce(new Response(new ReadableStream({
      start(controller) { controller.enqueue(encoder.encode(googleFrame([{ text: "Incomplete Gemini answer" }]))); },
      pull(controller) { controller.error(new TypeError("fetch failed")); },
    }), { headers: { "content-type": "text/event-stream" } }));
    const body = await assistantResponse(options()).text();
    expect(body).toContain("Gateway answer");
    expect(body).not.toContain("Incomplete Gemini answer");
    expect(body).not.toContain('"type":"error"');
    expect(gateway.call).toHaveBeenCalledTimes(1);
  });

  it("keeps Gemini listing search and its follow-up answer", async () => {
    fetchMock.mockResolvedValueOnce(new Response(googleFrame([{ functionCall: { name: "search_listings", args: filters }, thoughtSignature: "test-signature" }], "STOP"), { headers: { "content-type": "text/event-stream" } }));
    fetchMock.mockResolvedValueOnce(googleText("Found the Corolla"));
    const body = await assistantResponse(options()).text();
    expect(searchListings).toHaveBeenCalledWith(filters, expect.anything());
    expect(body).toContain("Found the Corolla");
    expect(body).toContain('"type":"tool-output-available"');
    expect(gateway.call).not.toHaveBeenCalled();
  });

  it.each([429, 503])("recovers from a Gemini error-only SSE frame (%s) after partial text", async (code) => {
    const frame = `data: ${JSON.stringify({ error: { code, message: "Temporary provider failure", status: code === 429 ? "RESOURCE_EXHAUSTED" : "UNAVAILABLE" } })}\n\n`;
    fetchMock.mockResolvedValueOnce(new Response(googleFrame([{ text: "Partial response to discard" }]) + frame, { headers: { "content-type": "text/event-stream" } }));
    const body = await assistantResponse(options()).text();
    expect(body).toContain("Gateway answer");
    expect(body).not.toContain("Partial response to discard");
    expect(body).not.toContain('"type":"error"');
    expect(gateway.call).toHaveBeenCalledTimes(1);
  });

  it("does not bypass a safety refusal", async () => {
    fetchMock.mockResolvedValueOnce(new Response(googleFrame([{ text: "I cannot help with that." }], "SAFETY"), { headers: { "content-type": "text/event-stream" } }));
    const body = await assistantResponse(options()).text();
    expect(body).toContain("I cannot help with that.");
    expect(gateway.call).not.toHaveBeenCalled();
  });

  it("does not fall back for malformed requests or provider policy denials", async () => {
    expect(shouldFallbackFromGemini(apiError(400))).toBe(false);
    expect(shouldFallbackFromGemini(apiError(403, "REGION_BLOCKED"))).toBe(false);
    expect(shouldFallbackFromGemini(new Error("Application failure"))).toBe(false);
  });

  it("does not fall back after an explicit cancellation", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementationOnce(async () => { controller.abort(); throw new DOMException("Stopped", "AbortError"); });
    const body = await assistantResponse({ ...options(), signal: controller.signal }).text();
    expect(gateway.call).not.toHaveBeenCalled();
    expect(body).toContain("aborted");
  });

  it("shows only the existing safe error if both providers fail, with no replay loop", async () => {
    fetchMock.mockResolvedValueOnce(googleError(429));
    gateway.call.mockRejectedValueOnce(new Error("PRIVATE PROVIDER ERROR"));
    const body = await assistantResponse(options()).text();
    expect(body).toContain('"errorText":"error"');
    expect(body).not.toContain("PRIVATE PROVIDER ERROR");
    expect(body).not.toContain("test-only-not-a-real-key");
    expect(gateway.call).toHaveBeenCalledTimes(1);
  });

  it("preserves photo and user text in both providers", async () => {
    const photoMessages: UIMessage[] = [{ id: "photo", role: "user", parts: [
      { type: "text", text: "What is this?" }, { type: "file", mediaType: "image/png", url: "data:image/png;base64,dGVzdA==" },
    ] }];
    fetchMock.mockResolvedValueOnce(googleError(429));
    await assistantResponse({ ...options(), messages: photoMessages }).text();
    const sent = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body ?? "{}");
    expect(sent.contents[0].parts).toEqual(expect.arrayContaining([{ text: "What is this?" }, { inlineData: { mimeType: "image/png", data: "dGVzdA==" } }]));
    expect(gatewayInput(photoMessages)).toEqual([{ role: "user", content: [
      { type: "input_text", text: "What is this?" }, { type: "input_image", image_url: "data:image/png;base64,dGVzdA==", detail: "auto" },
    ] }]);
  });

  it("keeps Gateway tool results and encrypted reasoning for the next step", async () => {
    const reasoning = { type: "reasoning", id: "reasoning-test", summary: [], encrypted_content: "test-encrypted-context" };
    const call = { type: "function_call", id: "call-test", call_id: "search-test", name: "search_listings", arguments: JSON.stringify(filters) };
    gateway.call.mockResolvedValueOnce(gatewayStream("", [reasoning, call])).mockResolvedValueOnce(gatewayStream("Found the listing"));
    const body = await assistantResponse({ ...options(), geminiKey: undefined }).text();
    expect(searchListings).toHaveBeenCalledWith(filters);
    expect(body).toContain("Found the listing");
    expect(body).toContain('"type":"tool-input-available"');
    expect(gateway.call).toHaveBeenCalledTimes(2);
    expect(gateway.call.mock.calls[1]?.[0].input).toEqual(expect.arrayContaining([reasoning, call, { type: "function_call_output", call_id: "search-test", output: JSON.stringify(await searchListings()) }]));
    expect(gateway.call.mock.calls[1]?.[0].model).toBe("openai/gpt-6-astra");
  });
});
