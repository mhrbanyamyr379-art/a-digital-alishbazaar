import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Deletes only the caller's own message and its own uploaded chat photos. */
export const deleteChatMessageForEveryone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.string().uuid().parse(data))
  .handler(async ({ data, context }) => {
    const [{ deleteMessageAndPhotos }, { supabaseAdmin }] = await Promise.all([
      import("./chat-message-deletion.server"),
      import("@/integrations/supabase/client.server"),
    ]);
    return deleteMessageAndPhotos({
      supabase: context.supabase,
      admin: supabaseAdmin,
      userId: context.userId,
      messageId: data,
    });
  });
