import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { chatPhotoPathSchema } from "./chat-photo";

const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Vary": "Authorization",
};

/** Stream as the caller, never issue a bearer storage link or use admin access. */
export async function serveChatPhoto(request: Request): Promise<Response> {
  const unavailable = (status = 404) => new Response("Photo unavailable", { status, headers: privateHeaders });
  try {
    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ") || authorization.length <= 7) return unavailable(401);
    const path = chatPhotoPathSchema.safeParse(new URL(request.url).searchParams.get("path"));
    if (!path.success) return unavailable();
    const base = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!base || !key) return unavailable(503);
    const client = createClient<Database>(base, key, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // getClaims alone can accept an unexpired token after account deletion.
    const { data: auth, error: authError } = await client.auth.getUser(authorization.slice(7));
    if (authError || !auth.user) return unavailable(401);
    const [conversationId, uploaderId] = path.data.split("/");
    const { data: conversation, error: conversationError } = await client.from("conversations")
      .select("id,buyer_id,seller_id").eq("id", conversationId).maybeSingle();
    if (conversationError || !conversation || (conversation.buyer_id !== auth.user.id && conversation.seller_id !== auth.user.id)) return unavailable();
    if (uploaderId !== conversation.buyer_id && uploaderId !== conversation.seller_id) return unavailable();
    const { data: messages, error: messageError } = await client.from("messages")
      .select("id").eq("conversation_id", conversationId).eq("sender_id", uploaderId)
      .contains("image_paths", [path.data]).is("deleted_at", null)
      .not("deleted_for", "cs", `{${auth.user.id}}`).limit(1);
    if (messageError || !messages?.length) return unavailable();
    // Authenticated Storage applies its existing participant policies again.
    // Pass the upstream stream through, rather than buffering a whole file.
    const upstream = await fetch(`${base}/storage/v1/object/authenticated/chat-images/${path.data.split("/").map(encodeURIComponent).join("/")}`, {
      headers: { Authorization: authorization, apikey: key },
      cache: "no-store", redirect: "error", signal: request.signal,
    });
    const type = upstream.headers.get("Content-Type")?.split(";")[0];
    if (!upstream.ok || !upstream.body || !type || !/^image\/(jpeg|png|webp|gif|avif)$/i.test(type)) {
      await upstream.body?.cancel();
      return unavailable();
    }
    return new Response(upstream.body, { headers: { ...privateHeaders, "Content-Type": type } });
  } catch {
    return unavailable();
  }
}