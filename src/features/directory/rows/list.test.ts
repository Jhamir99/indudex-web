import { describe, expect, it } from "vitest";
import type { Areas } from "@/shared/places/area-lists";
import { companyKinds, type CompanyRow } from "./companies";
import { searchForms } from "./index-search";
import { alphabetise, type CountryRow, isCountry, listFor } from "./list";

// The legacy's web/tests/unit/directory.test.ts (its lists and its A to Z; the address is data/address.ts's), on a
// small Index of three employers in Spain and France.

const areas: Areas = {
  regions: {
    es: { ES51: ["Cataluña", 9], ES30: ["Comunidad de Madrid", 4] },
  },
  provinces: { es: { ES511: ["Barcelona", 7], ES300: ["Madrid", 4] } },
} as unknown as Areas;
const names: Record<string, string> = {
  es: "España",
  fr: "Francia",
  ES51: "Cataluña",
  ES30: "Comunidad de Madrid",
  ES511: "Barcelona",
  ES300: "Madrid",
};
const countryName = (cc: string) => names[cc] ?? cc;
const areaName = (code: string) => names[code] ?? code;
const kinds = companyKinds({
  areas,
  groups: {},
  lang: "es",
  countryName,
  areaName,
});
// TECDATA is of Madrid but has most of its offers in Barcelona, as on the real Index.
const companies: CompanyRow[] = alphabetise(
  [
    new kinds.Employer([
      "TECDATA",
      5,
      "",
      { ES300: 2, ES511: 3 },
      "Madrid",
      "ES300",
    ]),
    new kinds.Employer(["Siemens", 2, "", { ES511: 2 }, "Barcelona", "ES511"]),
    new kinds.Employer(["Renault", 4, "", { fr: 4 }, "", ""]),
  ],
  "es",
);
const countries: CountryRow[] = alphabetise(
  [
    {
      cc: "es",
      name: "España",
      count: 11,
      at: 0,
      ...searchForms("España", "Spain"),
    },
    {
      cc: "fr",
      name: "Francia",
      count: 4,
      at: 0,
      ...searchForms("Francia", "France"),
    },
  ],
  "es",
);
const list = (over: Partial<Parameters<typeof listFor>[0]>) =>
  listFor({
    view: "companies",
    sort: "count",
    query: { named: [], words: [], whole: [] },
    chosen: [],
    chosenAreas: [],
    countries,
    companies,
    placeText: kinds.placeText,
    countryName,
    areaName,
    ...over,
  });
const said = (rows: ReturnType<typeof list>) =>
  rows.map((row) => (isCountry(row) ? row.cc : `${row.name} ${row.count}`));

describe("the Index's lists", () => {
  it("count each employer by its offers in the places chosen, the fullest first", () => {
    expect(said(list({ chosen: ["es"], chosenAreas: ["ES51"] }))).toEqual([
      "TECDATA 3",
      "Siemens 2",
    ]);
  });

  it("say an employer of another town by the place chosen where it has most offers, reading the rest from its row", () => {
    const tecdata = list({
      chosen: ["es"],
      chosenAreas: ["ES51"],
    })[0] as CompanyRow;
    expect([tecdata.total, tecdata.town, tecdata.note]).toEqual([
      5,
      "",
      "Barcelona, Cataluña, España",
    ]);
    expect(tecdata.form).toBe(companies[0]?.form);
  });

  it("list every employer by offers or A to Z", () => {
    expect(said(list({}))).toEqual(["TECDATA 5", "Renault 4", "Siemens 2"]);
    expect(said(list({ sort: "name" }))).toEqual([
      "Renault 4",
      "Siemens 2",
      "TECDATA 5",
    ]);
  });

  it("show the countries a search names, or those whose names hold its words", () => {
    expect(
      said(
        list({
          view: "countries",
          query: { named: ["fr"], words: [], whole: [] },
        }),
      ),
    ).toEqual(["fr"]);
    expect(
      said(
        list({
          view: "countries",
          query: { named: [], words: ["spain"], whole: ["spain"] },
        }),
      ),
    ).toEqual(["es"]);
  });

  it("keep a register company at 0 in its place, and say its place", () => {
    const registered = new kinds.Registered([
      "Kongsberg Maritime",
      "ES511",
      "Barcelona",
      "",
    ]);
    const rows = listFor({
      view: "companies",
      sort: "count",
      query: { named: [], words: [], whole: [] },
      chosen: ["es"],
      chosenAreas: ["ES51"],
      countries,
      companies: [...companies, registered],
      placeText: kinds.placeText,
      countryName,
      areaName,
    });
    expect(said(rows)).toContain("Kongsberg Maritime 0");
    expect(registered.note).toBe("Barcelona, Cataluña, España");
    expect(registered.country).toBe("es");
  });

  it("work a row's place out once, the first time it is read", () => {
    const siemens = companies[1] as CompanyRow;
    expect(siemens.where).toBe(siemens.where);
    expect(siemens.where.form).toContain("cataluna");
  });
});

describe("the Index's A to Z", () => {
  it("goes by the first letter or figure, past a bracket or a dash, and counts figures as numbers", () => {
    const items = alphabetise(
      [
        { name: "Item 10", at: 0 },
        { name: "(Beta) Zeta", at: 0 },
        { name: "alpha", at: 0 },
        { name: "Item 9", at: 0 },
        { name: "- Bravo", at: 0 },
      ],
      "es",
    );
    expect(
      [...items].sort((a, b) => a.at - b.at).map((item) => item.name),
    ).toEqual(["alpha", "(Beta) Zeta", "- Bravo", "Item 9", "Item 10"]);
  });
});
