import { supabase } from "@/integrations/supabase/client";

export type NotificationTab = "all" | "unread" | "read";
export const NOTIFICATION_PAGE_SIZE = 30;

/** Filter before paging, so older unread rows cannot disappear behind newer read rows. */
export async function fetchNotificationPage(userId: string, tab: NotificationTab, offset: number) {
  let query = supabase
    .from("notifications")
    .select("id,type,title,body,link,read_at,created_at,listing_id,conversation_id,actor_id", { count: "exact" })
    .eq("user_id", userId);
  if (tab === "unread") query = query.is("read_at", null);
  if (tab === "read") query = query.not("read_at", "is", null);
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + NOTIFICATION_PAGE_SIZE - 1);
  if (error) throw error;
  return { items: data ?? [], total: count ?? 0 };
}

export function nextNotificationOffset(
  lastPage: { items: readonly unknown[]; total: number },
  pages: readonly { items: readonly unknown[] }[],
) {
  const loaded = pages.reduce((sum, page) => sum + page.items.length, 0);
  return lastPage.items.length > 0 && loaded < lastPage.total ? loaded : undefined;
}