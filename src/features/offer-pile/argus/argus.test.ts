import { describe, expect, it } from "vitest";
import { buildTitleFilter, norm } from "./filters";
import { fold, unaccent } from "./text";

// Argus v1.11.0's own cases of the title filter (server-bot/test-filter.mjs: "An acronym positive is a whole word",
// "A place is not a field"), and the folding the search reads titles with.

describe("Argus's text helpers", () => {
  it("fold accents and case on both sides", () => {
    expect(unaccent("Électromécanicien")).toBe("Electromecanicien");
    expect(fold("Électromécanicien Naval")).toBe("electromecanicien naval");
    expect(norm).toBe(fold);
    expect(fold(null)).toBe("");
  });
});

describe("Argus's title filter", () => {
  it("matches an acronym positive as a whole word, a plain one as a substring", () => {
    const t = buildTitleFilter({
      positive: ["GIS", "PLC", "Engineer"],
      negative: [],
    });
    expect(t("GIS Specialist")).toBe(true);
    expect(t("PLC Programmer")).toBe(true);
    expect(t("Medewerker Logistiek")).toBe(false);
    expect(t("Bagisto Developer")).toBe(false);
    expect(t("Engineering Manager")).toBe(true);
  });

  it("does not take a place for a field", () => {
    const f = buildTitleFilter({
      positive: ["Marine", "Maritime", "Offshore"],
      negative: ["Senior"],
    });
    expect(
      f(
        "Chirurgien orthopédiste (spécialiste rachis) - Seine-Maritime (76) - Libéral H/F",
        "Seine-Maritime, Normandie, France",
      ),
    ).toBe(false);
    expect(
      f.explain(
        "Chirurgien orthopédiste - Seine-Maritime (76)",
        "Seine-Maritime, Normandie, France",
      ),
    ).toBe("the title's only keyword from your field is part of its place name");
    expect(
      f(
        "Garde-periscolaire à MARINES pour 1 enfant, 5 ans",
        "Marines, Val-d'Oise, France",
      ),
    ).toBe(false);
    expect(
      f(
        "Marine Surveyor - Seine-Maritime (76)",
        "Seine-Maritime, Normandie, France",
      ),
    ).toBe(true);
    expect(f("Offshore Engineer", "Offshore Base, Aberdeen")).toBe(true);
    expect(f("Chirurgien orthopédiste - Seine-Maritime (76)")).toBe(true);
    expect(
      f("Senior Marine Engineer - Seine-Maritime", "Seine-Maritime, France"),
    ).toBe(false);
    expect(f.explain("Plumber in Paris", "Paris, France")).toBe(
      "the title has no keyword from your field",
    );
  });

  it("blocks a negative word with its plural, and says which", () => {
    const f = buildTitleFilter({ positive: [], negative: ["Intern", "Lead"] });
    expect(f("Interns wanted")).toBe(false);
    expect(f("International Sales Engineer")).toBe(true);
    expect(f("Leadership Engineer")).toBe(true);
    expect(f.explain("Lead Engineer")).toBe('the title has the blocked word "Lead"');
  });
});
