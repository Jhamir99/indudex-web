import { beforeAll, describe, expect, it } from "vitest";
import {
  fixtureCatalogue,
  fixtureIndex,
  fixturePlaces,
} from "../test-fixtures";
import {
  compileGazetteer,
  countryNames,
  type Gazetteer,
  readQuery,
  scopeCountries,
} from "../words/query";
import { shardFiles } from "./shard-files";

// The legacy's cases of shardFiles (test/gates.test.mjs), then the spec's over the real index.
const index = {
  families: {
    "2144": {
      countries: {
        es: { files: ["offers/2144-es.json"], n: 1, bytes: 1 },
        se: {
          files: ["offers/2144-se-1.json", "offers/2144-se-2.json"],
          n: 2,
          bytes: 2,
        },
        xx: { files: ["offers/2144-xx.json"], n: 1, bytes: 1 },
        zz: { files: ["offers/2144-zz.json"], n: 1, bytes: 1 },
      },
    },
    "2142": {
      countries: { es: { files: ["offers/2142-es.json"], n: 1, bytes: 1 } },
    },
  },
};

describe("the parts a search needs (FR-5)", () => {
  it("are those the profile names; the unknown country's only when no country is chosen", () => {
    expect(
      shardFiles(index, { families: ["2144"], countries: ["es"] }),
    ).toEqual(["offers/2144-es.json"]);
    expect(shardFiles(index, { families: ["2144"], countries: [] })).toContain(
      "offers/2144-zz.json",
    );
    expect(
      shardFiles(index, {
        families: ["2144"],
        countries: ["es"],
        remote: true,
      }),
    ).toContain("offers/2144-xx.json");
    expect(shardFiles(index, { families: [], countries: [] })).toHaveLength(6);
  });

  describe("over the real index", () => {
    const real = fixtureIndex();
    const familiesIn = (cc: string) =>
      Object.values(real.families).filter((family) => family.countries[cc])
        .length;
    let gazetteer: Gazetteer;
    beforeAll(async () => {
      gazetteer = await compileGazetteer(
        fixturePlaces(),
        countryNames(fixtureCatalogue("countries")),
      );
    });

    it("asks one family in one country for its own files only", () => {
      const files = shardFiles(
        real,
        { families: ["2144"], countries: ["es"] },
        { optional: true },
      );
      expect(files).toEqual(real.families["2144"]?.countries.es?.files);
    });

    it("asks every family's files of one country, the trades' too", () => {
      const files = shardFiles(
        real,
        { families: [], countries: ["es"] },
        { optional: true },
      );
      expect(files.every((file) => /-es(-\d+)?\.json$/.test(file))).toBe(true);
      expect(
        new Set(files.map((file) => file.replace(/^offers\/(\d+)-.*$/, "$1")))
          .size,
      ).toBe(familiesIn("es"));
    });

    it("asks only the remote parts when remote work is chosen alone", () => {
      const files = shardFiles(
        real,
        { families: [], countries: [], remote: true, onlyRemote: true },
        { optional: true },
      );
      expect(files.length).toBeGreaterThan(0);
      expect(files.every((file) => /-xx(-\d+)?\.json$/.test(file))).toBe(true);
    });

    it("asks the newest offers, the trades' newest with them, when nothing is named", () => {
      expect(
        shardFiles(real, { families: [], countries: [] }, { optional: true }),
      ).toEqual([
        ...(real.latest.files ?? []),
        ...(real.latest.optional?.files ?? []),
      ]);
    });

    it("reaches over a border from a town typed near it", () => {
      const reach = scopeCountries(readQuery("Vigo", gazetteer), gazetteer, 50);
      expect(reach.toSorted()).toEqual(["es", "pt"]);
      const files = shardFiles(
        real,
        { families: ["2144"], countries: reach },
        { optional: true },
      );
      expect(files.some((file) => file.includes("-pt"))).toBe(true);
      expect(files.some((file) => file.includes("-es"))).toBe(true);
    });
  });
});
