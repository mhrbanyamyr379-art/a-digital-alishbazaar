import { describe, expect, it } from "vitest";
import { moderationSignals, ownedModerationPhoto, reportFailure } from "./moderation";
const ordinary = { price: 100, negotiable: false, duplicateTitle: false, duplicatePhoto: false, reports: 0, referenceCount: 8, medianPrice: 100, title: "موټر Toyota", description: "A clean car", contact: "+93 700123456" };
describe("fair background review signals", () => {
 it("leaves ordinary multilingual listings unflagged", () => expect(moderationSignals(ordinary)).toEqual([]));
 it("treats a free price only as a signal", () => expect(moderationSignals({...ordinary,price:0})).toEqual(["zero_price"]));
 it("does not flag negotiable prices", () => expect(moderationSignals({...ordinary,price:0,negotiable:true})).toEqual([]));
 it("requires enough same-currency reference listings for unusual price", () => expect(moderationSignals({...ordinary,price:1,referenceCount:4})).toEqual([]));
 it("signals a large price difference without a publication decision", () => expect(moderationSignals({...ordinary,price:1})).toEqual(["unusual_price"]));
 it("accepts seller-context duplicate title evidence", () => expect(moderationSignals({...ordinary,duplicateTitle:true})).toEqual(["duplicate_title"]));
 it("accepts exact seller-owned photo evidence", () => expect(moderationSignals({...ordinary,duplicatePhoto:true})).toEqual(["duplicate_photo"]));
 it("multiple reports only produce a review signal", () => expect(moderationSignals({...ordinary,reports:3})).toEqual(["multiple_reports"]));
 it("does not treat one report as proof", () => expect(moderationSignals({...ordinary,reports:1})).toEqual([]));
 it("flags explicit password solicitation", () => expect(moderationSignals({...ordinary,description:"Please send your password"})).toEqual(["suspicious_content"]));
 it("preserves normal contact numbers", () => expect(moderationSignals({...ordinary,contact:"+93 700123456"})).toEqual([]));
 it("flags URLs masquerading as telephone details", () => expect(moderationSignals({...ordinary,contact:"https://example.org"})).toEqual(["suspicious_contact"]));
});
describe("privileged moderation photo boundary", () => {
 const owner="83fcbcbd-9f26-41f5-804a-b7c62cc7b3a7";
 it("allows only the seller's upload folder",()=>expect(ownedModerationPhoto(`${owner}/photo.webp`,owner)).toBe(true));
 it("refuses another user's photo",()=>expect(ownedModerationPhoto(`00000000-0000-0000-0000-000000000000/photo.webp`,owner)).toBe(false));
 it("refuses remote URLs",()=>expect(ownedModerationPhoto("https://example.org/private.webp",owner)).toBe(false));
 it("refuses traversal",()=>expect(ownedModerationPhoto(`${owner}/../private.webp`,owner)).toBe(false));
});

describe("report write outcomes",()=>{
 it("only a successful write may show success",()=>expect(reportFailure(null,"en","Failed")).toBeNull());
 it("never turns duplicate rejection into success",()=>expect(reportFailure({code:"23505"},"en","Failed")).toBe("You have already reported this item."));
 it("surfaces rate-limit failures",()=>expect(reportFailure({message:"report rate limit"},"en","Failed")).toBe("Too many reports; please try again later."));
 it("surfaces network failures",()=>expect(reportFailure({message:"Failed to fetch"},"en","Failed")).toBe("Failed"));
});
