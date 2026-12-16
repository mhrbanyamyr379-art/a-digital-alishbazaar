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
          const result = await dispatchPushOutbox(
            supabaseAdmin,
            `cron:${crypto.randomUUID()}`,
            3,
          );
          return Response.json(
            { ok: true, ...result },
            { headers: { "Cache-Control": "no-store" } },
          );
        } catch (error) {
          console.error(
            "Push outbox dispatcher failed",
            error instanceof Error ? error.message : "Unknown error",
          );
          return Response.json(
            { ok: false, error: "Push dispatch failed" },
            { status: 500, headers: { "Cache-Control": "no-store" } },
          );
        }
      },
    },
  },
});
