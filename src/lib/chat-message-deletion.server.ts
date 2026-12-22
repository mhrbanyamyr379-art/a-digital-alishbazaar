import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type UserClient = SupabaseClient<Database>;
type AdminClient = SupabaseClient<Database>;

/** Only the exact upload folder used by the chat uploader is eligible for removal. */
export function ownedChatPhotoPaths(paths: string[], conversationId: string, userId: string): string[] {
  const prefix = `${conversationId}/${userId}/`;
  return [...new Set(paths.filter((path) => {
    const segments = path.split("/");
    return path.startsWith(prefix)
      && segments.length === 3
      && segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..")
      && !path.includes("\\")
      && !path.includes("%");
  }))];
}

interface DeleteMessageInput {
  supabase: UserClient;
  admin: AdminClient;
  userId: string;
  messageId: string;
}

/** Removes private files through Storage before allowing the privileged message update. */
export async function deleteMessageAndPhotos({ supabase, admin, userId, messageId }: DeleteMessageInput) {
  const { data: message, error } = await supabase
    .from("messages")
    .select("id,sender_id,conversation_id,image_paths,audio_path,deleted_at")
    .eq("id", messageId)
    .maybeSingle();
  if (error) throw new Error("Message deletion failed");
  if (!message || message.sender_id !== userId) throw new Error("Not authorized");
  if (message.deleted_at) return { ok: true as const };

  const paths = ownedChatPhotoPaths(message.image_paths ?? [], message.conversation_id, userId);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage.from("chat-images").remove(paths);
    if (storageError) throw new Error("Message photo deletion failed");
  }

  const audioPaths = ownedChatPhotoPaths(message.audio_path ? [message.audio_path] : [], message.conversation_id, userId);
  if (audioPaths.length > 0) {
    const { error: audioError } = await supabase.storage.from("chat-audio").remove(audioPaths);
    if (audioError) throw new Error("Message audio deletion failed");
  }

  const { error: deletionError } = await admin.rpc("delete_message_for_everyone", { _message_id: messageId });
  if (deletionError) throw new Error("Message deletion failed");
  return { ok: true as const };
}
