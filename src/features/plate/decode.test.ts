import { describe, expect, it } from "vitest";
import type { CatalogueIds } from "./catalogue-ids";
import { decodePlate, encodePlate, MAX_PLATE_CHARS } from "./codec";
import { toBase64url } from "./format/base64url";
import { crc16 } from "./format/crc16";
import { normaliseProfile, type ProfileInput } from "./profile";
import { refusal } from "./test-support";
import fixture from "./test-fixtures/catalogue-ids.json";

const ids: CatalogueIds = fixture.ids;

// The legacy's own "typical" profile (its test/codec.test.mjs).
const typical: ProfileInput = {
  families: ["2144", "3151"],
  specialties: ["2144.1.14", "2144.1.10"],
  countries: ["es", "nl", "no"],
  place: {
    cc: "es",
    name: "Bilbao, Basque Country",
    lat: 43.26271,
    lon: -2.92528,
    km: 50,
  },
  languages: ["en", "es"],
  degrees: ["naval", "mechanical"],
  level: "junior",
  maxYears: 3,
  highest: "master",
  remote: true,
  posted: 7,
  roles: ["mooring engineer", "naval architect"],
  vetoes: ["sales", "internships"],
  noWords: ["dredging"],
};

// A plate with the given body and its checksum, as a hand-made old plate.
function plateOf(body: number[]): string {
  const crc = crc16(body);
  return toBase64url([...body, crc >> 8, crc & 255]);
}

describe("decodePlate reads the legacy's plates", () => {
  // The plates and readings of the legacy's tests, versions 2 to 5: they are
  // in bookmarks and must keep their meaning.
  it.each([
    [
      "a version-2 plate",
      "AgMIAAAAAQAAAFoDAIEAAAADAAMKAhBtb29yaW5nIGVuZ2luZWVyD25hdmFsIGFyY2hpdGVjdAIBAAEIZHJlZGdpbmfxPQ",
      { ...typical, specialties: [], place: null },
    ],
    [
      "a version-2 plate with its two bits of posted window",
      "AgQAAAAAAAAAAAAAAAAAAAAAAAAAWtg",
      { posted: 30 },
    ],
    [
      "a version-3 plate, with no work mode and no pay",
      "AwcIAAAAAAAAAAAAAAAAAAACAAMAAAAAAQZCaWxiYW8Q5v7bA7jg",
      {
        families: ["2144"],
        countries: ["es", "nl"],
        remote: true,
        posted: 7,
        place: { cc: "es", name: "Bilbao", lat: 43.26, lon: -2.93, km: 50 },
      },
    ],
    [
      "a version-4 plate, with eight bytes of families",
      "BEAIAAAAAAAIAAABAAAAAAACAAoAAAAAACipcQ",
      {
        families: ["2144", "3522"],
        countries: ["es", "no"],
        languages: ["en"],
        minPay: 40,
        modes: ["remote"],
      },
    ],
    [
      "a version-5 plate, with two bytes of languages",
      "BQAIAAAAAAAAAAAAGAGAgAAAAAEAAAAAAAAAfzM",
      {
        families: ["2144"],
        countries: ["es"],
        languages: ["en", "hu"],
        degrees: ["naval"],
        maxYears: 3,
      },
    ],
  ] as const)("%s", (_, plate, profile) => {
    expect(decodePlate(plate, ids)).toEqual(
      normaliseProfile(profile as ProfileInput),
    );
  });

  it("refuses a version-1 plate as from an earlier version", () => {
    const versionOne = plateOf([
      1, 0, 0, 0, 0, 3, 0x40, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);

    expect(refusal(() => decodePlate(versionOne, ids))).toBe("earlier-version");
  });

  it("refuses a plate of a version newer than 6", () => {
    const versionSeven = plateOf([7, ...new Array<number>(30).fill(0)]);

    expect(refusal(() => decodePlate(versionSeven, ids))).toBe("newer-version");
  });
});

describe("decodePlate round trips", () => {
  it("reads back the typical profile exactly, countries in their order", () => {
    const back = decodePlate(encodePlate(typical, ids), ids);

    expect(back).toEqual(normaliseProfile(typical));
    expect(back.countries).toEqual(["es", "nl", "no"]);
    expect(back.place).toEqual({
      cc: "es",
      name: "Bilbao, Basque Country",
      lat: 43.26,
      lon: -2.93,
      km: 50,
    });
  });

  it("reads back every country alone", () => {
    for (const country of ids.countries) {
      expect(
        decodePlate(encodePlate({ countries: [country] }, ids), ids),
      ).toEqual(normaliseProfile({ countries: [country] }));
    }
  });

  it("reads back the last family, past bit 64", () => {
    const last = ids.families[ids.families.length - 1];

    expect(
      decodePlate(encodePlate({ families: [last] }, ids), ids).families,
    ).toEqual([last]);
  });

  it("reads back a town west of Greenwich with a short distance", () => {
    const place = {
      cc: "pt",
      name: "Viana do Castelo, Viana do Castelo",
      lat: 41.69,
      lon: -8.83,
      km: 10,
    } as const;

    expect(decodePlate(encodePlate({ place }, ids), ids).place).toEqual(place);
  });

  it("reads back a long word cut at 24 bytes, between two characters", () => {
    const back = decodePlate(
      encodePlate(
        {
          roles: [
            "Ingénieur études — mécanique (H/F)",
            "responsable de producción",
          ],
        },
        ids,
      ),
      ids,
    );

    for (const word of back.roles) {
      expect(new TextEncoder().encode(word).length).toBeLessThanOrEqual(24);
      expect(word).not.toContain("�");
    }
    expect("responsable de producción".startsWith(back.roles[1])).toBe(true);
  });

  it("reads the hidden temporary contracts and the posted window", () => {
    expect(decodePlate(encodePlate({ noTemp: true }, ids), ids).noTemp).toBe(
      true,
    );
    expect(decodePlate(encodePlate({ posted: 90 }, ids), ids).posted).toBe(90);
  });

  it("reads back the fullest profile whole", () => {
    const fullest: ProfileInput = {
      families: ids.families,
      specialties: ids.occupations,
      countries: ids.countries,
      languages: ids.languages,
      degrees: ids.degrees,
      vetoes: ids.vetoes,
      minPay: 999,
      noTemp: true,
    };

    expect(decodePlate(encodePlate(fullest, ids), ids)).toEqual(
      normaliseProfile(fullest),
    );
  });

  it("ignores entries the reader's catalogues do not have yet", () => {
    const shorter: CatalogueIds = {
      ...ids,
      countries: ids.countries.slice(0, ids.countries.indexOf("nl")),
      families: ids.families.slice(0, ids.families.indexOf("3151")),
    };

    const back = decodePlate(encodePlate(typical, ids), shorter);
    expect(back.countries).not.toContain("nl");
    expect(back.families).not.toContain("3151");
    expect(back.roles).toEqual(["mooring engineer", "naval architect"]);
  });
});

describe("decodePlate refuses what is not a plate", () => {
  const plate = encodePlate(typical, ids);

  it("refuses every single-character change", () => {
    for (let i = 0; i < plate.length; i++) {
      const other = plate[i] === "A" ? "B" : "A";
      const changed = plate.slice(0, i) + other + plate.slice(i + 1);

      expect(
        refusal(() => decodePlate(changed, ids)),
        `character ${i}`,
      ).toBeDefined();
    }
  });

  it("refuses a plate with a character missing", () => {
    expect(refusal(() => decodePlate(plate.slice(0, -1), ids))).toBeDefined();
  });

  // Zero bytes added at the end can pass the checksum (the legacy accepted
  // them, and read the checksum's first byte as more flags). The extra flags
  // byte must be 1 and the last: added letters are refused, or, when the
  // checksum's first byte happens to be 1 (one plate in 256), read the same
  // filters with "hide temporary contracts" on.
  it("refuses letters added at the end, for plates with and without extra flags", () => {
    const tails = ["A", "AA", "AAA", "AAAA", "B", "Q", "w", "AB"];
    const profiles: ProfileInput[] = [
      {},
      { countries: ["es"] },
      { families: ["2144"], roles: ["naval"], noTemp: true },
      { minPay: 45, modes: ["remote"] },
      typical,
    ];
    for (const profile of profiles) {
      const own = encodePlate(profile, ids);
      for (const tail of tails) {
        expect(
          refusal(() => decodePlate(own + tail, ids)),
          `${JSON.stringify(profile)} + ${tail}`,
        ).toBeDefined();
      }
    }
  });

  it("refuses junk and an empty plate", () => {
    expect(refusal(() => decodePlate("not a code!!", ids))).toBeDefined();
    expect(refusal(() => decodePlate("", ids))).toBe("too-short");
  });

  it("refuses a plate past the cap at once, without reading it", () => {
    const started = performance.now();

    expect(refusal(() => decodePlate("A".repeat(5_000_000), ids))).toBe(
      "wrong",
    );
    expect(performance.now() - started).toBeLessThan(100);
    expect(MAX_PLATE_CHARS).toBe(4000);
  });
});
