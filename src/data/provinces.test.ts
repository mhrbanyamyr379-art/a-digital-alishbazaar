import { describe, expect, it } from "vitest";
import { PROVINCES, cityName, cityValue } from "./provinces";

describe("localized city names with stable stored values", () => {
  it("covers every existing city in all 34 provinces without changing English values", () => {
    expect(PROVINCES).toHaveLength(34);
    for (const province of PROVINCES) {
      for (const city of province.cities) {
        expect(cityName(province.id, city, "en")).toBe(city);
        for (const lang of ["fa", "ps"] as const) {
          const label = cityName(province.id, city, lang);
          expect(label).toMatch(/[\u0600-\u06ff]/);
          expect(label).not.toMatch(/[a-z]/i);
          expect(cityValue(province.id, label)).toBe(city);
        }
      }
    }
  });
  it("displays language-specific city names and resolves suggestions to old filter values", () => {
    expect(cityName("kabul", "Kabul City", "fa")).toBe("شهر کابل");
    expect(cityName("kabul", "Kabul City", "ps")).toBe("کابل ښار");
    expect(cityValue("kabul", "کابل ښار")).toBe("Kabul City");
    expect(cityName("helmand", "Lashkargah", "ps")).toBe("لښکرګاه");
    expect(cityName("kabul", "شهر کابل", "ps")).toBe("کابل ښار");
  });
  it("leaves unknown and user-authored locations intact in every language", () => {
    for (const lang of ["fa", "ps", "en"] as const) {
      expect(cityName("kabul", "کوچه سوم، نزدیک مسجد", lang)).toBe("کوچه سوم، نزدیک مسجد");
      expect(cityName("unknown", "Kabul City", lang)).toBe("Kabul City");
      expect(cityName("herat", "Kabul City", lang)).toBe("Kabul City");
    }
    expect(cityValue("kabul", "my custom village")).toBe("my custom village");
    expect(cityValue("kabul", "شهر کاب")).toBe("شهر کاب");
    expect(cityName(null, null, "fa")).toBe("");
  });
});
