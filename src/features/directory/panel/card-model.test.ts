import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import es from "@messages/es.json";
import type { Catalogues } from "@/features/offer-pile";
import { payText, type Translate } from "@/features/results";
import {
  type Activities,
  activityName,
  cardFacts,
  cardModel,
  type CompanyCard,
  type Say,
  sizeText,
} from "./card-model";

// The panel's cases of the legacy's test/company-cards.test.mjs, in English as it wrote them, over 004's real families
// catalogue and the scrapper's activities (read from disk), with a look in Spanish.

const read = <Data>(path: string) =>
  JSON.parse(readFileSync(join(process.cwd(), path), "utf8")) as Data;
const families = read<Catalogues["families"]>(
  "src/features/offer-pile/test-fixtures/catalogues/families.json",
);
const activities = read<Activities>(
  "src/features/directory/test-fixtures/activities.json",
);
const sayIn = (locale: "en" | "es", messages: typeof en): Say => ({
  t: createTranslator({
    locale,
    messages,
    namespace: "Directory",
  }) as unknown as Translate,
  results: createTranslator({
    locale,
    messages,
    namespace: "Results",
  }) as unknown as Translate,
  locale,
});
const say = sayIn("en", en);
const countries: Record<string, string> = {
  be: "Belgium",
  nl: "Netherlands",
  es: "Spain",
};
const env = (where: Record<string, string> = {}, whereName = "") => ({
  where,
  whereName,
  families,
  countryName: (cc: string) => countries[cc] ?? cc,
});
const plain = (text: string) => text.replace(/ /g, " ");

const barry: CompanyCard = {
  g: [["engineers", 4]],
  f: [["2144", 4]],
  l: [
    ["Lebbeke", "be", 1],
    ["Gurb", "es", 1],
    ["Halle", "be", 1],
  ],
  ln: 4,
  pay: [40000, 50000, "EUR", "y", 1],
};
const brand = {
  name: "Barry Callebaut",
  note: "Engineers · Lebbeke, Belgium",
  count: 4,
  town: "Lebbeke",
};

describe("what a panel counts", () => {
  it("counts all an employer's offers; a register company's employer's offers in its town", () => {
    expect([
      cardFacts(brand, barry),
      cardFacts({ ...brand, count: 1, total: 4, there: true }, barry),
      cardFacts(
        { name: "Barry Callebaut Manufacturing Iberica, SAU", country: "es" },
        { b: "Barry Callebaut", n: 1 },
      ),
      cardFacts({ name: "Sandnes Elektriske AS", count: 0, country: "no" }, {}),
    ]).toEqual([
      { brand: "Barry Callebaut", count: 4 },
      { brand: "Barry Callebaut", count: 4 },
      { brand: "Barry Callebaut", count: 1 },
      { brand: "", count: 0 },
    ]);
  });
});

describe("what a panel says", () => {
  it("says its offers, what it hires for, where, the pay one states and in how many, and leads to them all", () => {
    const model = cardModel(brand, barry, null, env(), say);
    expect([
      model.name,
      model.note,
      model.count,
      model.here,
      model.seeks,
      model.facts.map((f) => [f.name, plain(f.value), f.note]),
      model.all,
    ]).toEqual([
      "Barry Callebaut",
      "Engineers · Lebbeke, Belgium",
      4,
      "",
      [{ name: "Engineers", n: 4, share: 1, roles: ["Mechanical"] }],
      [
        ["Where", "Lebbeke 1 · Gurb 1 · Halle 1 · and 1 more", ""],
        [
          "Pay",
          payText([40000, 50000, "EUR", "y"], "en", say.results),
          "in 1 of 4 offers",
        ],
      ],
      { hash: "#q=Barry+Callebaut&co=1", text: "See its offers →" },
    ]);
  });

  it("says how many of a narrowed row's offers are in the places chosen", () => {
    expect(
      cardModel(
        { ...brand, count: 1, total: 4, there: true },
        barry,
        null,
        env({ p: "x" }, "Netherlands"),
        say,
      ).here,
    ).toBe("1 in Netherlands");
  });

  it("says whose offers a register company leads to, and its sector", () => {
    const gurb = cardModel(
      {
        name: "Barry Callebaut Manufacturing Iberica, SAU",
        count: 0,
        country: "es",
        town: "Gurb",
      },
      { b: "Barry Callebaut", n: 1, a: "1082", r: "diba" },
      activities,
      env({ p: "x" }, "Spain"),
      say,
    );
    expect([
      gurb.count,
      gurb.whose,
      gurb.seeks,
      gurb.facts.map((f) => [f.name, f.value]),
      gurb.all?.text,
    ]).toEqual([
      null,
      "Barry Callebaut has 1 offer in Gurb today",
      [],
      [["Sector", "Cocoa and chocolate"]],
      "See the offers of Barry Callebaut →",
    ]);
  });

  it("says a company with no offers today leads to none, and what a register says of it", () => {
    expect(
      [
        cardModel(
          {
            name: "Sandnes Elektriske AS",
            count: 0,
            country: "no",
            town: "Sandnes",
          },
          { a: "4321", r: "brreg", p: 11, w: "https://sandnes-elektriske.no/" },
          activities,
          env(),
          say,
        ),
        cardModel({ ...brand, count: 0 }, {}, null, env(), say),
      ].map((m) => [
        m.count,
        m.whose,
        m.facts.map((f) => f.value),
        m.all,
        m.away?.text ?? "",
      ]),
    ).toEqual([
      [
        null,
        "",
        [activityName(activities, "4321", "brreg", "en"), "11 people"],
        null,
        "Website ↗",
      ],
      [0, "", [], null, ""],
    ]);
  });

  it("needs no 'in how many' for a pay all its offers state, and says the work modes", () => {
    expect(
      cardModel(
        { name: "Payco", count: 12 },
        {
          l: [["Berlin", "de", 12]],
          ln: 1,
          pay: [31000, 49000, "EUR", "y", 12],
          md: [4, 3, 3],
        },
        null,
        env(),
        say,
      ).facts.map((f) => [f.name, plain(f.value), f.note]),
    ).toEqual([
      ["Where", "Berlin 12", ""],
      ["Pay", payText([31000, 49000, "EUR", "y"], "en", say.results), ""],
      ["Work mode", "Remote 4 · Hybrid 3 · On-site 3", ""],
    ]);
  });

  it("names the registers its figures come from, and the register companies that belong to it", () => {
    expect(
      cardModel(
        brand,
        {
          ...barry,
          r: "diba",
          j: [["Barry Callebaut Manufacturing Iberica, SAU", "Gurb", "diba"]],
        },
        null,
        env(),
        say,
      ).notes,
    ).toEqual([
      "Register of the Diputació de Barcelona",
      "Register of the Diputació de Barcelona: Barry Callebaut Manufacturing Iberica, SAU (Gurb)",
    ]);
  });

  it("speaks Spanish, its numbers grouped", () => {
    const model = cardModel(
      { name: "Orange Business", count: 0, country: "no", town: "Oslo" },
      { b: "Orange Business", n: 1234 },
      null,
      env(),
      sayIn("es", es),
    );
    expect(model.whose).toBe("Orange Business tiene 1.234 ofertas en Oslo hoy");
  });
});

describe("the panel's words", () => {
  it("names an activity by the register's own table, or by its division or section", () => {
    expect(
      [
        ["1082", "diba"],
        ["2562", "sirene"],
        ["2562", "brreg"],
        ["4122", "diba"],
        ["C", "diba"],
        ["432", "diba"],
      ].map(([code, register]) =>
        activityName(activities, code, register, "en"),
      ),
    ).toEqual([
      "Cocoa and chocolate",
      "Machining",
      "Locks and hinges",
      "Non-residential building",
      "Manufacturing",
      "Building trades",
    ]);
  });

  it("says Sirene's band by its lowest figure and Norway's count as it is", () => {
    expect([
      sizeText(250, "sirene", say),
      sizeText(49, "brreg", say),
      sizeText(0, "diba", say),
    ]).toEqual(["250 people or more", "49 people", ""]);
  });
});
