import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import ca from "@messages/ca.json";
import en from "@messages/en.json";
import es from "@messages/es.json";
import { countryName, languageName } from "@/shared/labels";
import {
  REASON_KEYS,
  type ReasonNames,
  reasonText,
  STAGE_KEYS,
  type Translate,
} from "./reasons";

const MESSAGES = { en, es, ca };
const words = (
  locale: keyof typeof MESSAGES,
  namespace: "Reasons" | "Stages",
): Translate => {
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace });
  return (key, values) => t(key as Parameters<typeof t>[0], values);
};
const names = (locale: keyof typeof MESSAGES): ReasonNames => ({
  locale,
  or: MESSAGES[locale].Reasons.orJoin,
  and: MESSAGES[locale].Reasons.andJoin,
  country: (cc) => countryName(cc, locale),
  degree: (id) =>
    ({ mechanical: "Mecánica", electrical: "Electricidad" })[id] ?? id,
  language: (code) => languageName(code, locale),
});

describe("why an offer was left out, in words (FR-9, FR-12)", () => {
  it("has words for every reason and stage of the engine, in the three languages", () => {
    const keys = [...Object.values(REASON_KEYS), "modeHybrid", "modeRemote"];
    for (const [locale, messages] of Object.entries(MESSAGES)) {
      for (const key of keys)
        expect([
          locale,
          key,
          typeof (messages.Reasons as Record<string, string>)[key],
        ]).toEqual([locale, key, "string"]);
      for (const key of Object.values(STAGE_KEYS))
        expect([
          locale,
          key,
          typeof (messages.Stages as Record<string, string>)[key],
        ]).toEqual([locale, key, "string"]);
    }
  });

  it("words a reason with its values", () => {
    const t = words("es", "Reasons");
    const n = names("es");
    expect(
      reasonText(
        {
          stage: "LANGUAGE",
          reason: "language-not-spoken",
          languages: ["de", "nl"],
        },
        t,
        n,
      ),
    ).toBe("exige alemán y neerlandés");
    expect(
      reasonText(
        {
          stage: "PLACE",
          reason: "too-far",
          km: 25,
          places: ["Vigo", "Ourense"],
        },
        t,
        n,
      ),
    ).toBe("a más de 25 km de Vigo o Ourense");
    expect(
      reasonText(
        { stage: "TITLE", reason: "blocked-word", word: "senior" },
        t,
        n,
      ),
    ).toBe("el título tiene la palabra bloqueada «senior»");
    expect(
      reasonText(
        { stage: "COUNTRY", reason: "country-not-chosen", cc: "de" },
        t,
        n,
      ),
    ).toBe("en un país que no elegiste (Alemania)");
    expect(
      reasonText(
        { stage: "PAY", reason: "pay-under-minimum", yearlyEur: 42000 },
        t,
        n,
      ),
    ).toMatch(/^paga como mucho 42\.000\s€ al año$/);
    expect(
      reasonText({ stage: "MODE", reason: "mode-not-chosen", mode: "h" }, t, n),
    ).toBe("trabajo híbrido");
    expect(
      reasonText(
        { stage: "YEARS", reason: "years-over-cap", years: 5, cap: 3 },
        words("ca", "Reasons"),
        names("ca"),
      ),
    ).toBe("demana 5 anys d'experiència (el teu límit és 3)");
    expect(
      reasonText(
        {
          stage: "DEGREE",
          reason: "degree-not-held",
          degrees: ["mechanical", "electrical"],
        },
        t,
        n,
      ),
    ).toBe("exige una titulación que no indicaste (Mecánica o Electricidad)");
  });

  it("names each stage", () => {
    expect(words("es", "Stages")("PLACE")).toBe("fuera por distancia");
    expect(words("en", "Stages")("WORDS")).toBe("left out by search words");
  });
});
