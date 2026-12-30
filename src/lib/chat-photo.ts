import { z } from "zod";

// Exactly the conversation/uploader/file layout used by uploadChatImage.
const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const chatPhotoPathSchema = z.string().max(500).regex(
  new RegExp(`^${uuid}/${uuid}/[A-Za-z0-9_-]+\\.(?:jpg|jpeg|png|webp|gif|avif)$`, "i"),
);

export function chatPhotoUrl(path: string): string {
  return `/api/chat-photo?path=${encodeURIComponent(chatPhotoPathSchema.parse(path))}`;
}