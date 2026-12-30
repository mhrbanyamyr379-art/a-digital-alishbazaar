import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/chat-photo")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { serveChatPhoto } = await import("@/lib/chat-photo.server");
        return serveChatPhoto(request);
      },
    },
  },
});