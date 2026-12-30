import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchNotificationPage, nextNotificationOffset } from "./notification-pages";

const { query, from } = vi.hoisted(() => {
  const query = { select: vi.fn(), eq: vi.fn(), is: vi.fn(), not: vi.fn(), order: vi.fn(), range: vi.fn() };
  return { query, from: vi.fn() };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));

beforeEach(() => {
  vi.clearAllMocks();
  from.mockReturnValue(query);
  for (const method of [query.select, query.eq, query.is, query.not, query.order]) method.mockReturnValue(query);
  query.range.mockResolvedValue({ data: [{ id: "older-unread" }], count: 1, error: null });
});

describe("notification tab pages", () => {
  it("fetches older unread notifications directly instead of filtering the newest all-page", async () => {
    const page = await fetchNotificationPage("account", "unread", 0);
    expect(query.eq).toHaveBeenCalledWith("user_id", "account");
    expect(query.is).toHaveBeenCalledWith("read_at", null);
    expect(query.is.mock.invocationCallOrder[0]).toBeLessThan(query.range.mock.invocationCallOrder[0]!);
    expect(page.items).toEqual([{ id: "older-unread" }]);
  });
  it("filters read rows before paging", async () => {
    await fetchNotificationPage("account", "read", 30);
    expect(query.not).toHaveBeenCalledWith("read_at", "is", null);
    expect(query.range).toHaveBeenCalledWith(30, 59);
  });
  it("keeps all rows in the All tab with stable ordering and an exact matching total", async () => {
    await fetchNotificationPage("account", "all", 0);
    expect(query.is).not.toHaveBeenCalled();
    expect(query.not).not.toHaveBeenCalled();
    expect(query.select.mock.calls[0]?.[1]).toEqual({ count: "exact" });
    expect(query.order.mock.calls).toEqual([["created_at", { ascending: false }], ["id", { ascending: false }]]);
  });
  it("advances by actual returned rows when the service returns a short page", () => {
    const page = { items: Array(12), total: 45 };
    expect(nextNotificationOffset(page, [page])).toBe(12);
    expect(nextNotificationOffset(page, [page, page])).toBe(24);
  });
  it("stops when all matching rows are loaded or a successful page is empty", () => {
    const page = { items: Array(3), total: 3 };
    expect(nextNotificationOffset(page, [page])).toBeUndefined();
    expect(nextNotificationOffset({ items: [], total: 9 }, [page])).toBeUndefined();
  });
  it("does not turn a failed read into an empty notification tab", async () => {
    query.range.mockResolvedValue({ data: null, count: null, error: new Error("read failed") });
    await expect(fetchNotificationPage("account", "unread", 0)).rejects.toThrow("read failed");
  });
});