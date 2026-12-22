import { describe, expect, it } from "vitest";
import { listingSearchClauses, listingSearchPatterns } from "./listing-search";

// Convert PostgreSQL's whitespace class for the JavaScript test engine.
const matches = (query: string, text: string) => listingSearchPatterns(query)
  .every(pattern => new RegExp(pattern.replaceAll("[:space:]", "\\s"), "iu").test(text));

describe("listing word search", () => {
  it("matches Persian and Arabic kaf in both directions", () => {
    expect(matches("کتاب", "كتاب آموزش")).toBe(true);
    expect(matches("كتاب", "کتاب آموزش")).toBe(true);
  });
  it("matches Persian and Arabic yeh in both directions", () => {
    expect(matches("ترکی", "تركي")).toBe(true);
    expect(matches("تركي", "ترکی")).toBe(true);
  });
  it("matches joined, spaced and half-spaced words", () => {
    for (const text of ["آبمیوه", "آب میوه", "آب‌میوه"]) {
      for (const query of ["آبمیوه", "آب میوه", "آب‌میوه"]) expect(matches(query, text)).toBe(true);
    }
  });
  it("ignores word order but requires every word", () => {
    expect(matches("آموزش کتاب", "کتاب آموزش زبان")).toBe(true);
    expect(matches("آموزش کتاب", "کتاب داستان")).toBe(false);
  });
  it("ignores optional Arabic vowel marks and direction controls", () => {
    expect(matches("کتاب", "كِتاب")).toBe(true);
    expect(matches("‏کتاب", "کتاب")).toBe(true);
  });
  it("preserves distinct Pashto letters", () => {
    expect(matches("ښکلی", "ښكلي")).toBe(true);
    expect(matches("ښکلی", "شکلی")).toBe(false);
    expect(matches("سړی", "سری")).toBe(false);
    expect(matches("کې", "کي")).toBe(false);
  });
  it("preserves case-insensitive English substring search", () => {
    expect(matches("GX460 lexus", "LEXUS Gx460 American")).toBe(true);
    expect(matches("GX460 lexus", "Toyota Gx460")).toBe(false);
  });
  it("treats punctuation and regex characters literally", () => {
    expect(matches("Gx(460)+", "Gx(460)+")).toBe(true);
    expect(matches("Gx(460)+", "Gx460")).toBe(false);
    expect(matches("50%", "50% discount")).toBe(true);
  });
  it("quotes PostgREST filter values and retains title-only suggestions", () => {
    const pattern = listingSearchPatterns('a,b"c')[0];
    expect(listingSearchClauses('a,b"c', true)).toEqual([`title.imatch.${JSON.stringify(pattern)}`]);
    expect(listingSearchClauses("کتاب")[0]).toContain(",description.imatch.");
  });
  it("adds no clauses for empty search", () => {
    expect(listingSearchClauses(" ‌ ")).toEqual([]);
  });
});