import { describe, expect, it } from "vitest";
import { listingExpiryIso, listingNeedsRenewal, sellerPublicationStatus } from "./listing-validity";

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

describe("seller listing publication", () => {
  const now = Date.parse("2026-12-18T02:00:00Z");

  it("publishes a new listing immediately", () => {
    expect(sellerPublicationStatus("active", undefined, now)).toBe("active");
  });

  it("publishes a saved draft immediately", () => {
    expect(sellerPublicationStatus("active", { status: "draft" }, now)).toBe("active");
  });

  it("publishes a waiting listing immediately", () => {
    expect(sellerPublicationStatus("active", { status: "pending" }, now)).toBe("active");
  });

  it("keeps draft saves as drafts", () => {
    expect(sellerPublicationStatus("draft", { status: "active" }, now)).toBe("draft");
  });

  it("allows a live listing to be renewed without changing its reviewed status", () => {
    expect(sellerPublicationStatus("active", {
      status: "active",
      expires_at: "2026-12-19T02:00:00Z",
    }, now)).toBe("active");
  });

  it("keeps a legacy live listing without an expiry date active", () => {
    expect(sellerPublicationStatus("active", { status: "active", expires_at: null }, now)).toBe("active");
  });

  it("reactivates a sold listing immediately", () => {
    expect(sellerPublicationStatus("active", { status: "sold" }, now)).toBe("active");
  });

  it("renews an expired listing immediately", () => {
    expect(sellerPublicationStatus("active", {
      status: "active",
      expires_at: "2026-12-17T02:00:00Z",
    }, now)).toBe("active");
  });
});

describe("edit renewal eligibility", () => {
  const now = Date.parse("2026-12-21T00:00:00Z");
  it("renews an elapsed active listing when published from edit", () => {
    expect(listingNeedsRenewal({status: "active", expires_at: "2026-12-20T00:00:00Z"}, now)).toBe(true);
  });
  it("preserves the lifetime of a still-live listing", () => {
    expect(listingNeedsRenewal({status: "active", expires_at: "2027-12-21T00:00:00Z"}, now)).toBe(false);
  });
  it("does not treat a draft as an elapsed active listing", () => {
    expect(listingNeedsRenewal({status: "draft", expires_at: "2026-12-20T00:00:00Z"}, now)).toBe(false);
  });
});
