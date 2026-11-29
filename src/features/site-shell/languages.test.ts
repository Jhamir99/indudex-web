import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";
import { languageOf, languagesByName } from "./languages";

describe("languages", () => {
  it("lists every locale of the routing, by its own name in alphabetical order", () => {
    expect(languagesByName.map((language) => language.name)).toEqual([
      "Català",
      "English",
      "Español",
    ]);
    expect(languagesByName.map((language) => language.locale).sort()).toEqual(
      [...routing.locales].sort(),
    );
  });

  it("shows Catalan as CAT and the others by their two letters", () => {
    expect(
      routing.locales.map((locale) => [locale, languageOf(locale).code]),
    ).toEqual([
      ["en", "EN"],
      ["es", "ES"],
      ["ca", "CAT"],
    ]);
  });

  it("has a flag file for each language", () => {
    expect(languageOf("en").flag).toBe("/flags/gb.svg");
    expect(languageOf("es").flag).toBe("/flags/es.svg");
    expect(languageOf("ca").flag).toBe("/flags/es-ct.svg");
  });
});
