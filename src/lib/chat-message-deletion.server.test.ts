import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteMessageAndPhotos, ownedChatPhotoPaths } from "./chat-message-deletion.server";

const userId = "11111111-1111-4111-8111-111111111111";
const otherUserId = "22222222-2222-4222-8222-222222222222";
const conversationId = "33333333-3333-4333-8333-333333333333";
const messageId = "44444444-4444-4444-8444-444444444444";
const ownPath = `${conversationId}/${userId}/photo.webp`;
const otherPath = `${conversationId}/${otherUserId}/photo.webp`;

const maybeSingle = vi.fn();
const remove = vi.fn();
const rpc = vi.fn();
const supabase = {
  from: () => ({
    select: () => ({
      eq: () => ({ maybeSingle }),
    }),
  }),
  storage: { from: () => ({ remove }) },
};
const admin = { rpc };

function input() {
  return {
    supabase: supabase as never,
    admin: admin as never,
    userId,
    messageId,
  };
}

describe("owned chat photo paths", () => {
  it("keeps only unique files in the sender's exact upload folder", () => {
    expect(ownedChatPhotoPaths([
      ownPath,
      ownPath,
      otherPath,
      `${conversationId}/${userId}/../other.webp`,
      `${conversationId}/${userId}/nested/photo.webp`,
      `${conversationId}/${userId}/%2e%2e/photo.webp`,
      `${conversationId}/${userId}/bad\\photo.webp`,
    ], conversationId, userId)).toEqual([ownPath]);
  });
});

describe("delete a chat message for everyone", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    maybeSingle.mockResolvedValue({
      data: {
        id: messageId,
        sender_id: userId,
        conversation_id: conversationId,
        image_paths: [ownPath, otherPath],
        deleted_at: null,
      },
      error: null,
    });
    remove.mockResolvedValue({ data: [], error: null });
    rpc.mockResolvedValue({ error: null });
  });

  it("removes the sender's files before marking the message deleted", async () => {
    await expect(deleteMessageAndPhotos(input())).resolves.toEqual({ ok: true });
    expect(remove).toHaveBeenCalledWith([ownPath]);
    expect(rpc).toHaveBeenCalledWith("delete_message_for_everyone", { _message_id: messageId });
    expect(remove.mock.invocationCallOrder[0]).toBeLessThan(rpc.mock.invocationCallOrder[0] ?? 0);
  });

  it("rejects another sender's message without deleting files or changing the message", async () => {
    maybeSingle.mockResolvedValue({
      data: { id: messageId, sender_id: otherUserId, conversation_id: conversationId, image_paths: [otherPath], deleted_at: null },
      error: null,
    });
    await expect(deleteMessageAndPhotos(input())).rejects.toThrow("Not authorized");
    expect(remove).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("does not mark a message deleted when file removal fails", async () => {
    remove.mockResolvedValue({ data: null, error: { message: "storage failed" } });
    await expect(deleteMessageAndPhotos(input())).rejects.toThrow("Message photo deletion failed");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("removes voice files before marking a voice message deleted", async () => {
    const audioPath = `${conversationId}/${userId}/voice.webm`;
    maybeSingle.mockResolvedValue({ data: { id: messageId, sender_id: userId, conversation_id: conversationId, image_paths: [], audio_path: audioPath, deleted_at: null }, error: null });
    await expect(deleteMessageAndPhotos(input())).resolves.toEqual({ ok: true });
    expect(remove).toHaveBeenCalledWith([audioPath]);
    expect(remove.mock.invocationCallOrder[0]).toBeLessThan(rpc.mock.invocationCallOrder[0] ?? 0);
  });

  it("does not mark audio deleted when storage removal fails", async () => {
    maybeSingle.mockResolvedValue({ data: { id: messageId, sender_id: userId, conversation_id: conversationId, image_paths: [], audio_path: ownPath, deleted_at: null }, error: null });
    remove.mockResolvedValue({ error: { message: 'failed' } });
    await expect(deleteMessageAndPhotos(input())).rejects.toThrow('Message audio deletion failed');
    expect(rpc).not.toHaveBeenCalled();
  });

  it("allows text messages without calling file storage", async () => {
    maybeSingle.mockResolvedValue({
      data: { id: messageId, sender_id: userId, conversation_id: conversationId, image_paths: [], deleted_at: null },
      error: null,
    });
    await expect(deleteMessageAndPhotos(input())).resolves.toEqual({ ok: true });
    expect(remove).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledOnce();
  });
});
