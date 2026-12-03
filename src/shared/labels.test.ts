import { describe, expect, it } from "vitest";
import { countryName, labelOf, languageName } from "./labels";

describe("names in the page's language (FR-17)", () => {
  const family = {
    id: "2141",
    label: "Industrial and production",
    es: "Industriales y de producción",
    ca: "Industrials i de producció",
  };

  it("takes the catalogue's label for the locale, English when it has none", () => {
    expect(labelOf(family, "es")).toBe("Industriales y de producción");
    expect(labelOf(family, "ca")).toBe("Industrials i de producció");
    expect(labelOf(family, "en")).toBe("Industrial and production");
    expect(labelOf({ label: "Mechanical" }, "ca")).toBe("Mechanical");
    expect(labelOf({ label: "Mechanical", es: "Mecánica" }, "ca")).toBe(
      "Mecánica",
    );
    expect(labelOf({ label: "Mechanical", es: "Mecánica" }, "en")).toBe(
      "Mechanical",
    );
  });

  it("names languages and countries as the browser does in that language", () => {
    expect(languageName("de", "es")).toBe("alemán");
    expect(languageName("de", "ca")).toBe("alemany");
    expect(countryName("de", "en")).toBe("Germany");
    expect(countryName("es", "ca")).toBe("Espanya");
  });
});
