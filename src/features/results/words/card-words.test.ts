import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import ca from "@messages/ca.json";
import en from "@messages/en.json";
import es from "@messages/es.json";
import type { Offer } from "@/features/offer-pile";
import {
  ageText,
  contractText,
  dayText,
  hoursText,
  payText,
  titleOf,
  townLine,
  townWithCountry,
  type Translate,
  untranslated,
} from "./card-words";

const MESSAGES = { en, es, ca };
const words = (locale: keyof typeof MESSAGES): Translate => {
  const t = createTranslator({
    locale,
    messages: MESSAGES[locale],
    namespace: "Results",
  });
  return (key, values) => t(key as Parameters<typeof t>[0], values);
};
const offer = (fields: Partial<Offer>): Offer => ({
  id: "o",
  t: "Técnico de mantenimiento",
  c: "Acme",
  l: "",
  cc: "es",
  ci: "Vic",
  d: "2026-12-01",
  u: "https://example.org/1",
  s: "test",
  f: ["7233"],
  ...fields,
});
const NOW = Date.parse("2026-12-03T12:00:00Z");

describe("the card's words (FR-3 to FR-5, FR-12)", () => {
  it("takes the title in the page's language, the original when it has none", () => {
    const o = offer({
      t: "Elektriker (m/w/d)",
      te: "Electrician",
      ts: "Electricista",
    });
    expect(titleOf(o, "es")).toEqual({
      shown: "Electricista",
      translated: true,
    });
    expect(titleOf(o, "ca")).toEqual({
      shown: "Elektriker (m/w/d)",
      translated: false,
    });
    expect(
      titleOf(offer({ t: "Electricista", ts: "Electricista" }), "es"),
    ).toEqual({
      shown: "Electricista",
      translated: false,
    });
    expect([
      untranslated(offer({ nt: "de" }), "es"),
      untranslated(offer({ nt: "es" }), "es"),
    ]).toEqual([true, false]);
  });

  it("writes a town with its country unless the town names it (the legacy's rule)", () => {
    expect(townWithCountry("Brussels", "be", "Belgium")).toBe(
      "Brussels, Belgium",
    );
    expect(townWithCountry("Luxembourg", "lu", "Luxemburgo")).toBe(
      "Luxembourg",
    );
    expect(townWithCountry("Germany-Waldbronn", "de", "Alemania")).toBe(
      "Germany-Waldbronn",
    );
    expect(townWithCountry("Den Haag, Netherlands", "nl", "Países Bajos")).toBe(
      "Den Haag, Netherlands",
    );
    expect(townWithCountry("Anywhere", "xx", "")).toBe("Anywhere");
  });

  it("names a campaign by the town nearest the towns typed, and how many more", () => {
    const campaign = offer({
      ci: "Madrid",
      g: [40.42, -3.7],
      m: [
        ["Vigo", 42.24, -8.72],
        ["Sevilla", 37.39, -5.98],
      ],
    });
    expect(
      townLine(campaign, "es", [{ lat: 42.2, lon: -8.7 }], words("es")),
    ).toBe("Vigo, España y 2 ciudades más");
    expect(
      townLine(offer({ m: [["Manlleu", 42, 2.28]] }), "en", [], words("en")),
    ).toBe("Vic, Spain and one more town");
    expect(townLine(offer({ ci: "" }), "ca", [], words("ca"))).toBe("Espanya");
  });

  it("writes the pay in its currency and period, a top alone as «up to»", () => {
    expect([
      payText([0, 60000, "EUR", "y"], "en", words("en")),
      payText([0, 25, "EUR", "h"], "en", words("en")),
    ]).toEqual(["up to €60,000 a year", "up to €25 an hour"]);
    expect(payText([3500, 4500, "EUR", "m"], "es", words("es"))).toMatch(
      /^3\.500.*4\.500\s€ al mes$/,
    );
    expect(payText([40000, 40000, "GBP", "y"], "en", words("en"))).toBe(
      "£40,000 a year",
    );
    expect(payText([18.5, 22, "EUR", "h"], "ca", words("ca"))).toMatch(
      /18,50.*22,00\s€ l'hora/,
    );
  });

  it("writes the contract and the working time (the legacy's cases)", () => {
    const t = words("en");
    expect([
      contractText("t6", t),
      contractText("i", t),
      contractText("eo", t),
      hoursText("p20", t),
      hoursText("c", t),
      hoursText("", t),
    ]).toEqual([
      "Temporary · 6 months",
      "Permanent",
      "Agency work, option to stay",
      "Part-time · 20 h",
      "Full-time",
      "",
    ]);
    expect([
      contractText("t1", words("es")),
      contractText("e", words("ca")),
      contractText("zz", t),
    ]).toEqual(["Temporal · 1 mes", "ETT", ""]);
  });

  it("says how long ago, and writes a day out", () => {
    expect(
      [
        "2026-12-03",
        "2026-12-02",
        "2026-11-30",
        "2026-11-12",
        "2026-08-01",
        "2024-11-01",
        "2026-12-09",
        undefined,
      ].map((day) => ageText(day, "en", NOW)),
    ).toEqual([
      "today",
      "yesterday",
      "3 days ago",
      "3 weeks ago",
      "4 months ago",
      "2 years ago",
      "",
      "",
    ]);
    expect(ageText("2026-11-30", "es", NOW)).toBe("hace 3 días");
    expect([
      dayText("2026-12-14", "es", NOW),
      dayText("2027-01-02", "en", NOW),
      dayText("2026-02-30", "en", NOW),
    ]).toEqual(["14 de diciembre", "January 2, 2027", ""]);
  });
});
