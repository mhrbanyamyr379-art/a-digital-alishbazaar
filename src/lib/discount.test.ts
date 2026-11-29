import { describe, it, expect } from "vitest";
import { getDiscount } from "./discount";

describe("getDiscount", () => {
  it("computes percent and saved amount", () => {
    expect(getDiscount(800, 1000)).toEqual({ original: 1000, percent: 20, saved: 200 });
    expect(getDiscount(9000, 11500)?.percent).toBe(22);
  });
  it("is null without a higher previous price", () => {
    expect(getDiscount(1000, null)).toBeNull();
    expect(getDiscount(1000, 1000)).toBeNull();
    expect(getDiscount(1000, 900)).toBeNull();
  });
});
