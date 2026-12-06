import { describe, expect, it } from "vitest";
import { CATEGORIES, categoryById } from "./categories";
import { SUBCATEGORIES, isValidSubcategory, subcategoriesFor } from "./subcategories";

describe("approved marketplace taxonomy", () => {
  it("keeps the approved fifteen-category order and existing IDs", () => {
    expect(CATEGORIES.map((c) => c.id)).toEqual([
      "cars", "property", "jobs", "electronics", "mobiles", "services", "fashion",
      "home", "business", "education", "agriculture", "animals", "others", "baby", "sports",
    ]);
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(15);
  });

  it("keeps the approved subcategory order in each changed category", () => {
    const expected: Record<string, string[]> = {
      fashion: ["mens", "womens", "kids", "shoes", "bags", "watches", "jewelry", "traditional", "cosmetics", "skin_hair", "personal_care", "other"],
      home: ["furniture", "tables_chairs", "beds", "kitchen", "cookware", "decor", "carpets", "curtains", "home_appliances", "bedding", "other"],
      agriculture: ["plants", "trees", "pots", "garden_tools", "irrigation", "farm_land", "crops", "seeds", "fertilizer", "farm_machinery", "farm_tools", "other"],
      baby: ["kids", "toys", "strollers", "cribs", "feeding", "baby_care", "child_seats", "learning_play", "other"],
      sports: ["sports", "bicycles", "fitness", "ball_sports", "gaming", "music", "camping", "fishing", "board_games", "other"],
    };
    for (const [category, ids] of Object.entries(expected)) {
      expect(subcategoriesFor(category).map((s) => s.id)).toEqual(ids);
    }
  });

  it("preserves shared subcategories rather than removing them as duplicates", () => {
    expect(isValidSubcategory("fashion", "kids")).toBe(true);
    expect(isValidSubcategory("baby", "kids")).toBe(true);
    expect(isValidSubcategory("electronics", "gaming")).toBe(true);
    expect(isValidSubcategory("sports", "gaming")).toBe(true);
    expect(isValidSubcategory("others", "sports")).toBe(true);
  });

  it("accepts property gardens and rejects mismatched new-category pairs", () => {
    expect(isValidSubcategory("property", "garden")).toBe(true);
    expect(isValidSubcategory("home", "garden")).toBe(false);
    expect(isValidSubcategory("baby", "strollers")).toBe(true);
    expect(isValidSubcategory("sports", "strollers")).toBe(false);
    expect(isValidSubcategory("baby", "fitness")).toBe(false);
    expect(categoryById("unknown")).toBeUndefined();
  });

  it("provides one localized hierarchy and an Other fallback for every category", () => {
    expect(Object.keys(SUBCATEGORIES).sort()).toEqual(CATEGORIES.map((c) => c.id).sort());
    for (const category of CATEGORIES) {
      const subs = subcategoriesFor(category.id);
      expect(subs.at(-1)?.id).toBe("other");
      expect(new Set(subs.map((s) => s.id)).size).toBe(subs.length);
      for (const item of [category, ...subs]) {
        for (const lang of ["fa", "ps", "en"] as const) expect(item[lang].trim().length).toBeGreaterThan(0);
      }
    }
  });
});