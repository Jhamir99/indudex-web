import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  compileGazetteer,
  countryNames,
  type Gazetteer,
} from "@/features/offer-pile";
import { cardFile, cardKey } from "./card-key";
import {
  closeness,
  findEmployers,
  holds,
  rank,
  readSearch,
  searchForms,
} from "./index-search";

// The legacy's test/index-search.test.mjs, over 004's real countries catalogue (read from disk).

let gazetteer: Gazetteer;
beforeAll(async () => {
  const catalogue = JSON.parse(
    readFileSync(
      join(
        process.cwd(),
        "src/features/offer-pile/test-fixtures/catalogues/countries.json",
      ),
      "utf8",
    ),
  );
  gazetteer = await compileGazetteer({}, countryNames(catalogue));
});

describe("reading what was typed", () => {
  it("reads a country in English, Spanish, Catalan or capitals as that country", () => {
    expect(
      ["España", "spain", "Espanya", "ESPAÑA"].map(
        (q) => readSearch(q, gazetteer).named,
      ),
    ).toEqual(Array(4).fill(["es"]));
  });

  it("reads an employer and a country as the employer in that country", () => {
    expect(readSearch("Siemens España", gazetteer)).toEqual({
      named: ["es"],
      words: ["siemens"],
      whole: ["siemens", "espana"],
    });
    expect(readSearch("empresas de Alemania", gazetteer).named).toEqual(["de"]);
  });

  it("keeps part of a name a word, and splits on punctuation", () => {
    expect(readSearch("espa", gazetteer)).toEqual({
      named: [],
      words: ["espa"],
      whole: ["espa"],
    });
    expect(readSearch("e.on", gazetteer).words).toEqual(["e", "on"]);
  });
});

describe("finding employers", () => {
  const employers = [
    "E.ON",
    "Thyssen Krupp",
    "Ørsted",
    "Leonardo",
    "ABB",
    "ABB E-mobility",
    "Kabbage",
  ].map((name) => ({ name, ...searchForms(name) }));
  const find = (q: string) =>
    employers
      .filter((e) => holds(e, readSearch(q, gazetteer).words))
      .map((e) => e.name);

  it("finds a name typed run together, without accents, anywhere", () => {
    expect(find("thyssenkrupp")).toEqual(["Thyssen Krupp"]);
    expect(find("orsted")).toEqual(["Ørsted"]);
    expect(find("eon")).toEqual(["E.ON", "Leonardo"]);
  });

  it("puts the name itself first, then a name a word of which starts so, then the rest", () => {
    const words = readSearch("abb", gazetteer).words;
    expect(
      employers.filter((e) => holds(e, words)).map((e) => closeness(e, words)),
    ).toEqual([0, 1, 2]);
  });

  const listed = (
    [
      ["Actemium", { be: 4 }],
      ["Actemium Belgium", { nl: 2 }],
      ["Siemens", { de: 9, es: 3 }],
    ] as const
  ).map(([name, byCountry]) => ({ name, byCountry, ...searchForms(name) }));
  const shown = (q: string, ccs?: string[]) => {
    const read = readSearch(q, gazetteer);
    return findEmployers(listed, read, ccs)
      .sort((a, b) => rank(a, read) - rank(b, read))
      .map((e) => e.name);
  };

  it("finds a name typed whole with a country in it first, wherever its offers are", () => {
    expect(shown("actemium belgium")).toEqual(["Actemium Belgium", "Actemium"]);
  });

  it("keeps a chosen country's employers only, and lists a country's alone", () => {
    expect(shown("actemium", ["be"])).toEqual(["Actemium"]);
    expect(shown("españa")).toEqual(["Siemens"]);
  });

  it("lets a single letter not narrow the list, but puts the name typed with it first", () => {
    const groupe = ["Groupe Morgan", "Groupe E"].map((name) => ({
      name,
      byCountry: {},
      ...searchForms(name),
    }));
    const read = readSearch("Groupe E", gazetteer);
    expect([
      read.words,
      findEmployers(groupe, read).sort(
        (a, b) => rank(a, read) - rank(b, read),
      )[0]?.name,
    ]).toEqual([["groupe"], "Groupe E"]);
    expect(holds(searchForms("Spain", "España", "Espanya"), ["espa"])).toBe(
      true,
    );
  });

  it("finds employers by their place: town, province and region, by any of their names", () => {
    const placed = (
      [
        [
          "Barcelona Supercomputing Center",
          "Barcelona",
          ["Barcelona", "Cataluña", "catalunya"],
        ],
        [
          "Indra",
          "Madrid",
          ["Madrid", "Comunidad de Madrid", "Barcelona", "Cataluña"],
        ],
        ["Airtificial", "Santpedor", ["Barcelona", "Cataluña", "catalunya"]],
        ["Kongsberg", "Kongsberg", ["Buskerud", "Viken"]],
      ] as const
    ).map(([name, town, names]) => ({
      name,
      byCountry: { es: 0 },
      ...searchForms(name),
      where: searchForms(town, ...names),
    }));
    const near = (q: string) => {
      const read = readSearch(q, gazetteer);
      return findEmployers(placed, read)
        .sort((a, b) => rank(a, read) - rank(b, read))
        .map((e) => e.name);
    };
    expect(near("barcelona")).toEqual([
      "Barcelona Supercomputing Center",
      "Indra",
      "Airtificial",
    ]);
    expect(near("catalunya")).toEqual([
      "Barcelona Supercomputing Center",
      "Airtificial",
    ]);
    expect(near("santpedor")).toEqual(["Airtificial"]);
    expect(near("indra barcelona")).toEqual(["Indra"]);
  });
});

describe("the card's file", () => {
  it("files the fixture's employers and register companies where the processor did", () => {
    const fixtures = join(
      process.cwd(),
      "src/features/directory/test-fixtures",
    );
    const read = (path: string) =>
      JSON.parse(readFileSync(join(fixtures, path), "utf8"));
    const keys = new Set(Object.keys(read("cards/0.json").cards));
    const employers = (read("companies.json").companies as [string][])
      .map(([name]) => cardKey(name))
      .filter((key) => keys.has(key));
    const registered = (read("companies/no.json").companies as [string][])
      .map(([name]) => cardKey(name, "no"))
      .filter((key) => keys.has(key));
    expect(employers.length).toBeGreaterThan(30);
    expect(registered.length).toBeGreaterThan(5);
    expect(
      [...employers, ...registered].filter((key) => cardFile(key) !== 0),
    ).toEqual([]);
  });
});
