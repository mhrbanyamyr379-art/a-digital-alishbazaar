import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  APICallError, convertToModelMessages, createUIMessageStream,
  createUIMessageStreamResponse, stepCountIs, streamText, tool,
  type UIMessage, type UIMessageChunk, type UIMessageStreamWriter,
} from "ai";
import {
  streamResponse, type ResponsesInputItem, type ResponsesResponse,
} from "@lovable.dev/ai-gateway";
import { z } from "zod";

export const listingSearchSchema = z.object({
  query: z.string().nullable().describe("Short keyword matched in title/description, in the user's language or English"),
  category: z.string().nullable().describe("Category id"),
  subcategory: z.string().nullable().describe("Subcategory id"),
  province: z.string().nullable().describe("Province id, e.g. kabul"),
  city: z.string().nullable().describe("City or district name"),
  condition: z.string().nullable().describe("Condition id"),
  currency: z.enum(["AFN", "USD"]).nullable(),
  maxPrice: z.number().nullable(),
  minPrice: z.number().nullable(),
  sort: z.enum(["newest", "price_low", "price_high"]).nullable(),
});

interface AssistantOptions {
  messages: UIMessage[];
  system: string;
  signal: AbortSignal;
  geminiKey?: string;
  runId?: string;
  searchListings: (input: z.infer<typeof listingSearchSchema>) => Promise<unknown>;
}

// Inspect only structured provider failures; never log errors containing request credentials.
export function shouldFallbackFromGemini(error: unknown): boolean {
  if (error instanceof Error && error.name === "AbortError") return false;
  if (APICallError.isInstance(error)) {
    if (error.cause instanceof TypeError && /fetch|network/i.test(error.cause.message)) return true;
    const status = error.statusCode;
    if (status === 401 || status === 408 || status === 429 || (status !== undefined && status >= 500 && status <= 599)) return true;
    if (status === 400 || status === 403) {
      let body: unknown;
      try { body = JSON.parse(error.responseBody ?? "{}"); } catch { return false; }
      const parsed = z.object({ error: z.object({
        message: z.string().optional(),
        details: z.array(z.object({ reason: z.string().optional() })).optional(),
      }).optional() }).safeParse(body);
      if (!parsed.success) return false;
      const providerError = parsed.data.error;
      return providerError?.details?.some((d) => [
        "API_KEY_INVALID", "API_KEY_EXPIRED", "API_KEY_SERVICE_BLOCKED", "API_KEY_HTTP_REFERRER_BLOCKED", "API_KEY_IP_ADDRESS_BLOCKED",
      ].includes(d.reason ?? "")) === true || /api key (not valid|is invalid|expired|not found)/i.test(providerError?.message ?? "");
    }
    return false;
  }
  // Failed HTTP transport is a temporary service failure, not a model refusal.
  return error instanceof TypeError && /fetch|network/i.test(error.message);
}

async function geminiChunks(options: AssistantOptions, key: string): Promise<UIMessageChunk[]> {
  const provider = createGoogleGenerativeAI({ apiKey: key });
  let failure: unknown;
  const result = streamText({
    model: provider("gemini-3.5-flash-lite"),
    system: options.system,
    messages: await convertToModelMessages(options.messages),
    abortSignal: options.signal,
    maxRetries: 0,
    include: { rawChunks: true },
    onChunk: ({ chunk }) => {
      if (chunk.type !== "raw" || failure !== undefined) return;
      // Google's SDK can ignore an error-only SSE frame. Preserve that terminal error
      // before parsed chunks strip it, while keeping refusals on the original provider.
      const parsed = z.object({ error: z.object({ code: z.number(), message: z.string() }).passthrough() }).safeParse(chunk.rawValue);
      if (parsed.success) failure = new APICallError({
        message: "Gemini stream failed", statusCode: parsed.data.error.code,
        url: "https://generativelanguage.googleapis.com", requestBodyValues: {},
        responseBody: JSON.stringify(parsed.data),
      });
    },
    // The SDK's default logs entire provider errors. Keep the first failure privately.
    onError: ({ error }) => { failure ??= error; },
    stopWhen: stepCountIs(5),
    tools: {
      search_listings: tool({
        description: "Search active Alish marketplace listings. Use null for unknown filters.",
        inputSchema: listingSearchSchema,
        execute: options.searchListings,
      }),
    },
  });
  const chunks: UIMessageChunk[] = [];
  const reader = result.toUIMessageStream({
    originalMessages: options.messages,
    onError: (error) => { failure ??= error; return "error"; },
  }).getReader();
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  options.signal.throwIfAborted();
  if (failure !== undefined) throw failure;
  return chunks;
}

export function gatewayInput(messages: UIMessage[]): ResponsesInputItem[] {
  type InputContent = { type: "input_text"; text: string } | { type: "input_image"; image_url: string; detail: "auto" };
  return messages.map((message): ResponsesInputItem => ({
    role: "user",
    content: message.parts.flatMap<InputContent>((part) => {
      if (part.type === "text") return [{ type: "input_text" as const, text: part.text }];
      if (part.type === "file") return [{ type: "input_image" as const, image_url: part.url, detail: "auto" as const }];
      return [];
    }),
  }));
}

async function gatewayResponse(options: AssistantOptions, writer: UIMessageStreamWriter) {
  const input = gatewayInput(options.messages);
  let runId = options.runId;
  writer.write({ type: "start" });
  for (let step = 0; step < 5; step++) {
    options.signal.throwIfAborted();
    writer.write({ type: "start-step" });
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: options.system,
      input,
      reasoning: { effort: "low", summary: "auto" },
      include: ["reasoning.encrypted_content"],
      tools: [{
        type: "function", name: "search_listings",
        description: "Search active Alish marketplace listings. Use null for unknown filters.",
        parameters: z.toJSONSchema(listingSearchSchema), strict: true,
      }],
    }, { signal: options.signal, ...(runId ? { runId } : {}) });
    runId ??= stream.runId;
    const textParts = new Set<string>();
    const reasoningParts = new Set<string>();
    let output: ResponsesResponse["output"] | undefined;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta" || event.type === "response.refusal.delta") {
        const id = `${step}-${event.item_id}-${event.content_index}`;
        if (!textParts.has(id)) { writer.write({ type: "text-start", id }); textParts.add(id); }
        writer.write({ type: "text-delta", id, delta: event.delta });
      } else if (event.type === "response.reasoning_summary_text.delta") {
        const id = `${step}-${event.item_id}-${event.summary_index}`;
        if (!reasoningParts.has(id)) { writer.write({ type: "reasoning-start", id }); reasoningParts.add(id); }
        writer.write({ type: "reasoning-delta", id, delta: event.delta });
      } else if (event.type === "response.completed" || event.type === "response.incomplete") {
        output = event.response.output;
      }
    }
    for (const id of textParts) writer.write({ type: "text-end", id });
    for (const id of reasoningParts) writer.write({ type: "reasoning-end", id });
    if (!output) throw new Error("Gateway stream ended before completion");
    // Retain encrypted reasoning and full tool-call context without provider-side storage.
    for (const item of output) {
      if (item.type === "message" || item.type === "reasoning" || item.type === "function_call") input.push(item);
    }
    const calls = output.filter((item) => item.type === "function_call");
    for (const call of calls) {
      let args: unknown;
      try { args = JSON.parse(call.arguments); } catch { args = null; }
      const parsed = listingSearchSchema.safeParse(args);
      writer.write({ type: "tool-input-available", toolCallId: call.call_id, toolName: call.name, input: args });
      const result = call.name === "search_listings" && parsed.success
        ? await options.searchListings(parsed.data)
        : { error: "Invalid search filters", listings: [] };
      writer.write({ type: "tool-output-available", toolCallId: call.call_id, output: result });
      input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) });
    }
    writer.write({ type: "finish-step" });
    if (!calls.length || step === 4) { writer.write({ type: "finish" }); return; }
  }
}

export function assistantResponse(options: AssistantOptions): Response {
  return createUIMessageStreamResponse({
    headers: { "Cache-Control": "no-store" },
    stream: createUIMessageStream({
      originalMessages: options.messages,
      onError: () => options.signal.aborted ? "aborted" : "error",
      execute: async ({ writer }) => {
        const key = options.geminiKey?.trim();
        if (key) {
          try {
            // Hold this one bounded model response until successful: a failed partial answer
            // must not leak into the fallback or duplicate text/tool cards in the user's chat.
            const chunks = await geminiChunks(options, key);
            for (const chunk of chunks) writer.write(chunk);
            return;
          } catch (error) {
            options.signal.throwIfAborted();
            if (!shouldFallbackFromGemini(error)) throw error;
          }
        }
        // Exactly one fallback path. Gateway SDK owns safe transport retries and credentials.
        await gatewayResponse(options, writer);
      },
    }),
  });
}
