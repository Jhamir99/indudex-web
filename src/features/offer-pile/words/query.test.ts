import { beforeAll, describe, expect, it } from "vitest";
import type { Offer, Places } from "../pile/pile-files";
import { makeLocation } from "../judge/location";
import { fixtureCatalogue, fixturePlaces } from "../test-fixtures";
import {
  compileGazetteer,
  countryNames,
  type Gazetteer,
  readQuery,
  scopeCountries,
} from "./query";
import { wordsOf } from "./words";

// The legacy's test/query.test.mjs, its cases of the reading and of the place made of it (its builder's cases of
// names used as words are the processor's), then the same reading over the real places.json.

// A small places.json: [shown, other, region, cc, lat, lon, offers, other names].
const places: Places["places"] = [
  ["Vigo", "", "Galicia", "es", 42.24, -8.72, 40],
  ["Redondela", "", "Galicia", "es", 42.28, -8.61, 3],
  ["Valença", "", "Viana do Castelo", "pt", 42.03, -8.64, 2],
  ["Bergen", "", "Vestland", "no", 60.39, 5.32, 33],
  ["Bergen", "", "Lower Saxony", "de", 52.81, 9.96, 1],
  [
    "München",
    "Munich",
    "Bavaria",
    "de",
    48.14,
    11.58,
    900,
    ["Múnich", "Monaco di Baviera"],
  ],
  ["Genève", "Geneva", "Geneva", "ch", 46.2, 6.14, 80, ["Ginebra", "Genf"]],
  ["Saint-Étienne", "", "Auvergne-Rhône-Alpes", "fr", 45.43, 4.39, 12],
  ["Tromsø", "", "Troms", "no", 69.65, 18.96, 9],
  ["A Coruña", "", "Galicia", "es", 43.37, -8.4, 20],
  ["Orange", "", "Provence", "fr", 44.14, 4.81, 5],
  ["Laval", "", "Pays de la Loire", "fr", 48.07, -0.77, 6],
  ["Luxembourg", "", "Luxembourg", "lu", 49.61, 6.13, 70],
  ["St", "", "", "fr", 45.0, 3.0, 1],
  ["Valencia", "", "Valencia", "es", 39.47, -0.38, 531],
  [
    "Valence",
    "",
    "Auvergne-Rhône-Alpes",
    "fr",
    44.93,
    4.91,
    302,
    ["Valença", "Valencia"],
  ],
];
const countries = [
  { iso: "es", names: ["Spain", "España"] },
  { iso: "no", names: ["Norway", "Noruega"] },
  { iso: "de", names: ["Germany", "Alemania", "Deutschland"] },
  { iso: "fr", names: ["France", "Francia"] },
  { iso: "gb", names: ["United Kingdom", "UK"] },
  { iso: "lu", names: ["Luxembourg"] },
];

let g: Gazetteer;
beforeAll(async () => {
  g = await compileGazetteer({ places, ambiguous: ["orange"] }, countries);
});
const towns = (query: string, gazetteer = g) =>
  readQuery(query, gazetteer)
    .towns.map((town) => `${town.name}/${town.cc}`)
    .sort();

describe("places in the words typed (FR-13)", () => {
  it("reads towns and leaves the job's words", () => {
    expect(towns("Vigo")).toEqual(["Vigo/es"]);
    expect(readQuery("mechanical engineer Vigo", g).words).toEqual([
      "mechanical",
      "engineer",
    ]);
    expect(readQuery("ingeniero cerca de Vigo", g).words).toEqual([
      "ingeniero",
    ]);
    expect(readQuery("ingeniero en Vigo y alrededores", g).words).toEqual([
      "ingeniero",
    ]);
    expect(towns("Barcelona y Vigo, Bergen")).toEqual([
      "Bergen/de",
      "Bergen/no",
      "Vigo/es",
    ]);
  });

  it("keeps two towns of one name unless a country follows", () => {
    expect(towns("Bergen")).toEqual(["Bergen/de", "Bergen/no"]);
    expect(towns("Bergen, Norway")).toEqual(["Bergen/no"]);
    expect(readQuery("Bergen, Norway", g).countries).toEqual([]);
  });

  it("prefers a town's own name over another town's name for it in another language", () => {
    expect(towns("delineante valencia")).toEqual(["Valencia/es"]);
    expect(towns("Valence")).toEqual(["Valence/fr"]);
    expect(towns("Valença")).toEqual(["Valença/pt"]);
  });

  it("reads names in other languages and spellings, whole only", () => {
    expect(towns("Múnich")).toEqual(["München/de"]);
    expect(towns("muenchen")).toEqual(["München/de"]);
    expect(towns("tromso engineer")).toEqual(["Tromsø/no"]);
    expect(towns("saint etienne")).toEqual(["Saint-Étienne/fr"]);
    expect(towns("etienne")).toEqual([]);
    expect(towns("a coruña")).toEqual(["A Coruña/es"]);
    expect(towns("ST engineer")).toEqual([]);
  });

  it("takes a name the pile uses as a word for a town only after a cue or before its country", () => {
    expect(towns("Orange")).toEqual([]);
    expect(readQuery("Orange", g).words).toEqual(["orange"]);
    expect(towns("engineer in Orange")).toEqual(["Orange/fr"]);
    expect(towns("Orange, France")).toEqual(["Orange/fr"]);
  });

  it("reads countries, and a town named as its country is the country", () => {
    expect(readQuery("ingeniero Alemania", g).countries).toEqual(["de"]);
    expect(readQuery("ingeniero Alemania", g).words).toEqual(["ingeniero"]);
    expect(readQuery("Luxembourg", g).countries).toEqual(["lu"]);
    expect(readQuery("ingeniero en Vigo", g).said).toEqual(["vigo"]);
  });

  it("loses nothing typed: the words left and the place words are all the words", () => {
    for (const query of [
      "mechanical engineer Vigo",
      "Orange, France",
      "ingeniero cerca de Vigo y alrededores",
      "R&D in Genf; C++",
      "x, y,, z",
    ]) {
      const reading = readQuery(query, g);
      expect([query, [...reading.words, ...reading.placeWords].sort()]).toEqual(
        [query, wordsOf(query).sort()],
      );
    }
  });

  it("reaches the countries of the towns within the distance of a town typed", () => {
    expect(scopeCountries(readQuery("Vigo", g), g, 50).sort()).toEqual([
      "es",
      "pt",
    ]);
  });

  it("reads words as words without a gazetteer", () => {
    expect(readQuery("engineer Vigo")).toEqual({
      words: ["engineer", "vigo"],
      placeWords: [],
      towns: [],
      countries: [],
      said: [],
    });
  });
});

describe("the place made of a reading (FR-8 with FR-13)", () => {
  const at = (
    t: string,
    g2: [number, number] | undefined,
    more: Partial<Offer> = {},
  ): Offer => ({
    id: "o",
    t,
    c: "Acme",
    l: "",
    cc: more.cc ?? "es",
    ci: "",
    d: "",
    u: "https://example.org/1",
    s: "test",
    f: ["2144"],
    ...(g2 ? { g: g2 } : {}),
    ...more,
  });
  const locate = (query: string, countries: string[] = [], remote = false) => {
    const reading = readQuery(query, g);
    return makeLocation({
      countries: [...countries, ...reading.countries],
      remote,
      places: reading.towns,
      said: reading.said,
      km: 25,
    });
  };

  it("keeps offers near the town, over the border too, or naming it", () => {
    const only = locate("Vigo");
    expect(only(at("Engineer", [42.28, -8.61]))).toBeNull();
    expect(only(at("Engineer", [42.03, -8.64], { cc: "pt" }))).toBeNull();
    expect(only(at("Engineer", [40.42, -3.7]))?.stage).toBe("PLACE");
    expect(only(at("Engineer", [48.85, 2.35], { cc: "fr" }))?.stage).toBe(
      "COUNTRY",
    );
    expect(only(at("Engineer - Vigo", [40.42, -3.7]))).toBeNull();
    expect(
      only(at("Engineer", [40.42, -3.7], { c: "Vigo Shipyards" })),
    ).toBeNull();
    expect(
      only(at("Engineer", [40.42, -3.7], { l: "Madrid; Vigo" })),
    ).toBeNull();
    expect(only(at("Engineer", undefined, { cc: "xx" }))?.stage).toBe(
      "COUNTRY",
    );
  });

  it("does not count a name joined by a hyphen", () => {
    const noord = makeLocation({
      countries: [],
      remote: false,
      places: [{ name: "Noord", cc: "nl", lat: 52.4, lon: 4.9 }],
      said: ["noord"],
      km: 25,
    });
    expect(
      noord(
        at("Engineer", [51.56, 5.09], {
          cc: "nl",
          l: "Tilburg, Noord-Brabant",
        }),
      )?.stage,
    ).toBe("PLACE");
  });

  it("keeps all of another country chosen, and the town's own country around the town only", () => {
    const both = locate("Vigo", ["fr", "es"]);
    expect(both(at("Engineer", [48.85, 2.35], { cc: "fr" }))).toBeNull();
    expect(both(at("Engineer", [40.42, -3.7]))?.stage).toBe("PLACE");
    expect(locate("")(at("Engineer", [48.85, 2.35], { cc: "fr" }))).toBeNull();
    const remoteAlone = locate("", [], true);
    expect([
      remoteAlone(at("Engineer", undefined, { cc: "xx" })),
      remoteAlone(at("Engineer", [48.85, 2.35], { cc: "fr" }))?.stage,
    ]).toEqual([null, "COUNTRY"]);
  });

  it("finds a campaign near or named by any of its towns", () => {
    const only = locate("Vigo");
    expect(
      only(
        at("Engineer", [40.42, -3.7], {
          ci: "Madrid",
          m: [["Vigo", 42.24, -8.72], ["Sevilla", 37.39, -5.98], ["Aldea"]],
        }),
      ),
    ).toBeNull();
    expect(
      only(at("Engineer", [40.42, -3.7], { ci: "Madrid", m: [["Vigo"]] })),
    ).toBeNull();
    expect(
      only(
        at("Engineer", [40.42, -3.7], {
          ci: "Madrid",
          m: [["Sevilla", 37.39, -5.98]],
        }),
      )?.stage,
    ).toBe("PLACE");
  });
});

describe("the reading over the real towns in use (FR-13)", () => {
  let real: Gazetteer;
  beforeAll(async () => {
    real = await compileGazetteer(
      fixturePlaces(),
      countryNames(fixtureCatalogue("countries")),
    );
  });

  it("reads the spec's examples", () => {
    expect(towns("Bergen, Norway", real)).toEqual(["Bergen/no"]);
    expect(readQuery("ingeniero cerca de Vigo", real)).toMatchObject({
      words: ["ingeniero"],
      towns: [expect.objectContaining({ name: "Vigo", cc: "es" })],
    });
    expect(towns("delineante Valencia", real)).toEqual(["Valencia/es"]);
    expect(readQuery("PLC Girona", real)).toMatchObject({
      words: ["plc"],
      towns: [expect.objectContaining({ name: "Girona", cc: "es" })],
    });
    expect(readQuery("ingenieur Deutschland", real).countries).toEqual(["de"]);
    expect(readQuery("enginyer Alemanya", real).countries).toEqual(["de"]);
  });

  it("reads a name the real pile uses as a word as a word, and as a town after a cue", () => {
    const ambiguous = fixturePlaces().ambiguous;
    expect(ambiguous.length).toBeGreaterThan(0);
    const name = ambiguous[0] ?? "";
    expect(readQuery(name, real).towns).toEqual([]);
    expect(readQuery(`engineer in ${name}`, real).towns.length).toBeGreaterThan(
      0,
    );
  });
});
