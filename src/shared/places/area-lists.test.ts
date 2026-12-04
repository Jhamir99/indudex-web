import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  areaHits,
  areaLabel,
  areaListsOf,
  type Areas,
  type Ticks,
  codesFrom,
  codesOf,
  pickArea,
  provincesOf,
  tickAllAreas,
  tickAllProvinces,
  tickArea,
  ticksFrom,
  ticksOf,
} from "./area-lists";

// The legacy's test/areas.test.mjs, its cases of the ticks, the lists, the search box and the names (its cases of
// inAreas are 004's, of the Index's places 010's), then the spec's over the real regions.json.

const regions = ["ES30", "ES51", "ES61"];
const provinces = [
  "ES300",
  "ES511",
  "ES512",
  "ES513",
  "ES514",
  "ES611",
  "ES618",
];

describe("the ticks under a country and their codes (FR-6)", () => {
  it("reads codes as ticks", () => {
    expect(provincesOf("ES51", provinces)).toEqual([
      "ES511",
      "ES512",
      "ES513",
      "ES514",
    ]);
    const whole = ticksFrom([], regions, provinces);
    expect([whole.whole, [...whole.regions], whole.provinces.size]).toEqual([
      true,
      regions,
      7,
    ]);
    expect(ticksFrom(["DE2"], regions, provinces).whole).toBe(true);
    const cat = ticksFrom(["ES51"], regions, provinces);
    expect([cat.whole, [...cat.regions], [...cat.provinces]]).toEqual([
      false,
      ["ES51"],
      ["ES511", "ES512", "ES513", "ES514"],
    ]);
    const two = ticksFrom(["ES511", "ES512", "ES30"], regions, provinces);
    expect([[...two.regions], [...two.provinces]]).toEqual([
      ["ES30", "ES51"],
      ["ES300", "ES511", "ES512"],
    ]);
  });

  it("reads ticks as codes, and back", () => {
    expect(codesFrom(regions, provinces, regions, provinces)).toEqual([]);
    expect(codesFrom(regions, provinces, [], [])).toEqual([]);
    expect(
      codesFrom(
        regions,
        provinces,
        ["ES51"],
        ["ES511", "ES512", "ES513", "ES514"],
      ),
    ).toEqual(["ES51"]);
    expect(codesFrom(regions, provinces, ["ES51"], [])).toEqual(["ES51"]);
    expect(
      codesFrom(
        regions,
        provinces,
        ["ES51", "ES30"],
        ["ES511", "ES512", "ES300"],
      ),
    ).toEqual(["ES30", "ES511", "ES512"]);
    expect(codesFrom(regions, provinces, ["ES51"], ["ES611"])).toEqual([
      "ES51",
    ]);
    for (const codes of [["ES51"], ["ES30", "ES511", "ES512"], ["ES61"]]) {
      const ticks = ticksFrom(codes, regions, provinces);
      expect(
        codesFrom(
          regions,
          provinces,
          [...ticks.regions],
          [...ticks.provinces],
        ).sort(),
      ).toEqual([...codes].sort());
    }
  });
});

describe("the lists and their ticks", () => {
  const data: Areas = {
    regions: {
      es: {
        ES30: ["Comunidad de Madrid", 4533],
        ES51: ["Cataluña", 3118],
        ES61: ["Andalucía", 0],
      },
    },
    provinces: {
      es: {
        ES300: ["Madrid", 4533],
        ES511: ["Barcelona", 2899],
        ES512: ["Girona", 68],
      },
    },
  };
  const lists = areaListsOf(data, "es", "es");

  it("lists the regions with offers A to Z, and ticks them", () => {
    expect(lists.regions.map(([code]) => code)).toEqual(["ES51", "ES30"]);
    let ticks: Ticks = ticksOf(["ES511"], lists);
    expect([[...ticks.regions], [...ticks.provinces]]).toEqual([
      ["ES51"],
      ["ES511"],
    ]);
    ticks = tickAllAreas(lists, false);
    expect([
      ticks.regions.size,
      ticks.provinces.size,
      codesOf(lists, ticks),
    ]).toEqual([0, 0, []]);
    ticks = tickAllAreas(lists, true);
    expect([
      ticks.regions.size,
      ticks.provinces.size,
      codesOf(lists, ticks),
    ]).toEqual([2, 3, []]);
    ticks = tickArea("region", "ES51", false, lists, ticks);
    expect([[...ticks.provinces], codesOf(lists, ticks)]).toEqual([
      ["ES300"],
      ["ES30"],
    ]);
    ticks = tickArea("region", "ES51", true, lists, ticks);
    expect(codesOf(lists, ticks)).toEqual([]);
    ticks = tickArea("region", "ES30", false, lists, ticks);
    ticks = tickArea("province", "ES512", false, lists, ticks);
    expect(codesOf(lists, ticks)).toEqual(["ES511"]);
  });

  it("ticks a region's provinces all or none", () => {
    let ticks: Ticks = ticksOf(["ES51"], lists);
    ticks = tickAllProvinces("ES51", lists, ticks, false);
    expect([
      [...ticks.regions],
      ticks.provinces.size,
      codesOf(lists, ticks),
    ]).toEqual([["ES51"], 0, ["ES51"]]);
    ticks = tickAllProvinces("ES51", lists, ticks, true);
    expect([...ticks.provinces]).toEqual(["ES511", "ES512"]);
  });

  it("picks an area found by the search box", () => {
    const three = areaListsOf(
      {
        regions: { es: { ...data.regions.es, ES61: ["Andalucía", 578] } },
        provinces: {
          es: {
            ...data.provinces.es,
            ES611: ["Almería", 40],
            ES618: ["Sevilla", 300],
          },
        },
      },
      "es",
      "es",
    );
    let ticks = pickArea("ES511", three, ticksOf([], three), true);
    expect(codesOf(three, ticks)).toEqual(["ES511"]);
    ticks = pickArea("ES30", three, ticks, true);
    expect(codesOf(three, ticks).sort()).toEqual(["ES30", "ES511"]);
    ticks = pickArea("ES512", three, ticks, true);
    expect(codesOf(three, ticks).sort()).toEqual(["ES30", "ES51"]);
    expect(
      codesOf(three, pickArea("ES51", three, ticksOf([], three), false)),
    ).toEqual(["ES51"]);
    expect(
      codesOf(
        three,
        pickArea("ES512", three, ticksOf(["ES51", "ES30"], three), true),
      ).sort(),
    ).toEqual(["ES30", "ES512"]);
  });

  it("finds regions and provinces by any name's word start, the fullest first", () => {
    const many: Areas = {
      regions: {
        es: {
          ES30: ["Comunidad de Madrid", 4533],
          ES51: ["Cataluña", "catalunya", "catalonia", 3118],
        },
        it: { ITC4: ["Lombardia", 2061], ITF4: ["Puglia", 300] },
        lu: { LU000: ["Luxembourg", 600] },
      },
      provinces: {
        es: {
          ES300: ["Madrid", 4533],
          ES511: ["Barcelona", 2899],
          ES512: ["Girona", 68],
        },
        it: { ITF47: ["Bari", 67], ITF48: ["Barletta-Andria-Trani", 4] },
      },
    };
    const options = {
      fold: (text: string) =>
        text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(),
      countryName: (cc: string) => ({ es: "España", it: "Italia" })[cc] ?? cc,
      locale: "es",
    };
    expect(
      areaHits(many, "bar", options).map((hit) => `${hit.name} · ${hit.place}`),
    ).toEqual([
      "Barcelona · Cataluña · España",
      "Bari · Puglia · Italia",
      "Barletta-Andria-Trani · Puglia · Italia",
    ]);
    expect(areaHits(many, "catalunya", options).map((hit) => hit.code)).toEqual(
      ["ES51"],
    );
    expect([
      areaHits(many, "madrid", options).map((hit) => hit.code),
      areaHits(many, "luxembourg", options).length,
      areaHits(many, "", options).length,
    ]).toEqual([["ES30"], 0, 0]);
  });

  it("names an area the page's way", () => {
    expect([
      areaLabel("ES51", "Cataluña", "ca"),
      areaLabel("ES51", "Cataluña", "es"),
      areaLabel("BE21", "Prov. Antwerpen", "nl"),
      areaLabel("NL42", "Limburg (NL)", "nl"),
      areaLabel("FR1", "Ile-de-France", "fr"),
      areaLabel(
        "BE10",
        "Région de Bruxelles-Capitale/ Brussels Hoofdstedelijk Gewest",
        "nl",
      ),
    ]).toEqual([
      "Catalunya",
      "Cataluña",
      "Antwerpen",
      "Limburg",
      "Île-de-France",
      "Brussels Hoofdstedelijk Gewest",
    ]);
  });
});

describe("over the real regions in use (FR-6)", () => {
  const real = JSON.parse(
    readFileSync(
      join(process.cwd(), "src/features/offer-pile/test-fixtures/regions.json"),
      "utf8",
    ),
  ) as Areas;
  const spain = areaListsOf(real, "es", "es");
  const whole = ticksOf([], spain);

  it("writes no code for Spain whole, ES51 for Catalonia alone, ES512 for Girona alone", () => {
    expect(codesOf(spain, whole)).toEqual([]);
    let catalonia: Ticks = tickAllAreas(spain, false);
    catalonia = tickArea("region", "ES51", true, spain, catalonia);
    expect(codesOf(spain, catalonia)).toEqual(["ES51"]);
    const girona = pickArea("ES512", spain, whole, true);
    expect(codesOf(spain, girona)).toEqual(["ES512"]);
  });

  it("names Spain's regions in Catalan on Catalan pages", () => {
    const names = areaListsOf(real, "es", "ca").regions.map(([, name]) => name);
    expect(names).toContain("Catalunya");
  });
});
