import { describe, expect, it } from "vitest";
import type { CatalogueIds } from "./catalogue-ids";
import {
  DEGREE_BYTES,
  encodePlate,
  FAMILY_BYTES,
  LANGUAGE_BYTES,
  MAX_PLATE_CHARS,
} from "./codec";
import { fromBase64url } from "./format/base64url";
import type { ProfileInput } from "./profile";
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

describe("encodePlate", () => {
  // Made by the legacy's encodeProfile (JustJans/indudex@9fba678) with the
  // same catalogues: the same profile must make the same plate.
  it.each([
    ["an empty profile", {}, "BgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwc"],
    [
      "the typical profile",
      typical,
      "BgcIAAAAAQAAAAAAWgMAAIEAAAADAAMKAhBtb29yaW5nIGVuZ2luZWVyD25hdmFsIGFyY2hpdGVjdAIBAAEIZHJlZGdpbmcCLTEBFkJpbGJhbywgQmFzcXVlIENvdW50cnkQ5v7bAwDrOw",
    ],
    [
      "the typical profile with work modes, pay and no temporary contracts",
      {
        ...typical,
        modes: ["hybrid", "remote"],
        minPay: 45,
        payStated: true,
        noTemp: true,
      },
      "BucIAAAAAQAAAAAAWgMAAIEAAAADAAMKAhBtb29yaW5nIGVuZ2luZWVyD25hdmFsIGFyY2hpdGVjdAIBAAEIZHJlZGdpbmcCLTEBFkJpbGJhbywgQmFzcXVlIENvdW50cnkQ5v7bAy0B5Bw",
    ],
  ])("writes the legacy's plate for %s", (_, profile, plate) => {
    expect(encodePlate(profile, ids)).toBe(plate);
  });

  it("writes only URL-safe letters", () => {
    expect(encodePlate(typical, ids)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("keeps an empty profile tiny and a typical one short", () => {
    expect(encodePlate({}, ids).length).toBeLessThanOrEqual(39);
    expect(encodePlate(typical, ids).length).toBeLessThan(150);
  });

  it("keeps the fullest profile under the cap", () => {
    const word = (n: number) => `${"x".repeat(20)}${n}`;
    const fullest: ProfileInput = {
      families: ids.families,
      specialties: ids.occupations,
      countries: ids.countries,
      languages: ids.languages,
      degrees: ids.degrees,
      vetoes: ids.vetoes,
      roles: Array.from({ length: 20 }, (_, i) => word(i)),
      noWords: Array.from({ length: 20 }, (_, i) => word(i)),
      place: { cc: "es", name: "y".repeat(80), lat: 41.4, lon: 2.2, km: 50 },
      minPay: 999,
      noTemp: true,
    };

    expect(encodePlate(fullest, ids).length).toBeLessThan(MAX_PLATE_CHARS);
  });

  it("leaves out an id the catalogue does not have", () => {
    expect(
      encodePlate(
        { families: ["2144", "not-a-family"], countries: ["es", "zz"] },
        ids,
      ),
    ).toBe(encodePlate({ families: ["2144"], countries: ["es"] }, ids));
  });

  it("leaves out a town whose country the catalogue does not have", () => {
    expect(
      encodePlate(
        { place: { cc: "zz", name: "Nowhere", lat: 1, lon: 1, km: 10 } },
        ids,
      ),
    ).toBe(encodePlate({ countries: ["zz"] }, ids));
  });

  it("adds one byte for hiding temporary contracts, and nothing when it is off", () => {
    const plain = fromBase64url(encodePlate(typical, ids));
    const hiding = fromBase64url(
      encodePlate({ ...typical, noTemp: true }, ids),
    );

    expect(hiding.length - plain.length).toBe(1);
  });

  it("has room for every catalogue entry", () => {
    expect(ids.families.length).toBeLessThanOrEqual(FAMILY_BYTES * 8);
    expect(ids.languages.length).toBeLessThanOrEqual(LANGUAGE_BYTES * 8);
    expect(ids.degrees.length).toBeLessThanOrEqual(DEGREE_BYTES * 8);
  });
});
