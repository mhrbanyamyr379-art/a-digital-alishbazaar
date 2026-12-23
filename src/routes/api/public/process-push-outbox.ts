import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/process-push-outbox")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { dispatchPushOutbox } = await import("@/lib/push.server");
          const { dispatchListingPush } = await import("@/lib/listing-push.server");
          const worker = `cron:${crypto.randomUUID()}`;
          const [result, listings] = await Promise.all([
            dispatchPushOutbox(supabaseAdmin, worker, 3),
            dispatchListingPush(supabaseAdmin, worker, 3),
          ]);
          // Review has its own failure boundary and never changes push delivery.
          const { dispatchModeration } = await import("@/lib/moderation.server");
          await dispatchModeration(supabaseAdmin, worker).catch(() => console.error("Listing review postponed"));
          return Response.json(
            { ok: true, ...result, listings },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch (error) {
          console.error(
            "Push outbox dispatcher failed",
            error instanceof Error ? error.message : "Unknown error",
          );
          // Review has its own failure boundary and never changes push delivery.
          const { dispatchModeration } = await import("@/lib/moderation.server");
          await dispatchModeration(supabaseAdmin, worker).catch(() => console.error("Listing review postponed"));
          return Response.json(
            { ok: false, error: "Push dispatch failed" },
            { status: 500, headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
