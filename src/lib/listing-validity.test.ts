import { describe, expect, it } from "vitest";
import { listingExpiryIso } from "./listing-validity";

describe("365-day listing validity", () => {
  it("sets publication expiry exactly 365 days later", () => {
    expect(listingExpiryIso(Date.parse("2026-12-18T01:10:00Z")))
      .toBe("2027-12-18T01:10:00.000Z");
  });
  it("grants a renewed listing a fresh 365 days even across a leap year", () => {
    expect(listingExpiryIso(Date.parse("2028-01-01T12:30:00Z")))
      .toBe("2028-12-31T12:30:00.000Z");
  });
});