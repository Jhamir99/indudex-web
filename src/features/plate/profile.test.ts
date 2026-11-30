import { describe, expect, it } from "vitest";
import {
  familyOfSpecialty,
  isEmptyProfile,
  normaliseProfile,
  PLACE_KM,
  PROFILE_VERSION,
} from "./profile";

const bilbao = { cc: "es", name: "Bilbao", lat: 43.2627, lon: -2.9253, km: 50 };

describe("normaliseProfile", () => {
  it("fills every field with its default when nothing came in", () => {
    expect(normaliseProfile()).toEqual({
      v: PROFILE_VERSION,
      families: [],
      specialties: [],
      countries: [],
      place: null,
      languages: [],
      degrees: [],
      level: "any",
      maxYears: null,
      highest: "none",
      remote: false,
      posted: 0,
      modes: [],
      minPay: 0,
      payStated: false,
      noTemp: false,
      roles: [],
      vetoes: [],
      noWords: [],
    });
  });

  it("sorts the sets and drops their repeats", () => {
    const profile = normaliseProfile({
      families: ["3522", "2144", "2144"],
      languages: ["fr", "en", "fr"],
      degrees: ["naval", "civil"],
      vetoes: ["shifts", "agency"],
      modes: ["remote", "onsite", "remote"],
    });

    expect(profile.families).toEqual(["2144", "3522"]);
    expect(profile.languages).toEqual(["en", "fr"]);
    expect(profile.degrees).toEqual(["civil", "naval"]);
    expect(profile.vetoes).toEqual(["agency", "shifts"]);
    expect(profile.modes).toEqual(["onsite", "remote"]);
  });

  it("keeps the countries in the visitor's order, without repeats", () => {
    expect(
      normaliseProfile({ countries: ["nl", "es", "nl"] }).countries,
    ).toEqual(["nl", "es"]);
  });

  it("brings each specialty's family along", () => {
    const profile = normaliseProfile({
      families: ["3522"],
      specialties: ["2144.1.14"],
    });

    expect(profile.specialties).toEqual(["2144.1.14"]);
    expect(profile.families).toEqual(["2144", "3522"]);
  });

  it("brings the town's country along, after the chosen ones", () => {
    const profile = normaliseProfile({ countries: ["nl"], place: bilbao });

    expect(profile.place).toEqual({
      cc: "es",
      name: "Bilbao",
      lat: 43.26,
      lon: -2.93,
      km: 50,
    });
    expect(profile.countries).toEqual(["nl", "es"]);
  });

  it("gives a town with no distance of its list the usual one", () => {
    expect(normaliseProfile({ place: { ...bilbao, km: 30 } }).place?.km).toBe(
      PLACE_KM,
    );
  });

  it.each([
    ["no name", { ...bilbao, name: "  " }],
    ["off the globe", { ...bilbao, lat: 95 }],
    ["no number for a coordinate", { ...bilbao, lon: "west" }],
    ["a country code that is not one", { ...bilbao, cc: "ESP" }],
  ])("takes a town with %s for no town", (_, place) => {
    expect(normaliseProfile({ place }).place).toBeNull();
  });

  it("sets a value outside its list to the default", () => {
    const profile = normaliseProfile({
      level: "expert",
      maxYears: 4,
      highest: "diploma",
      posted: 14,
      modes: ["office"],
    });

    expect([
      profile.level,
      profile.maxYears,
      profile.highest,
      profile.posted,
      profile.modes,
    ]).toEqual(["any", null, "none", 0, []]);
  });

  it("keeps the values that are in their lists", () => {
    const profile = normaliseProfile({
      level: "senior",
      maxYears: 5,
      highest: "master",
      posted: 90,
    });

    expect([
      profile.level,
      profile.maxYears,
      profile.highest,
      profile.posted,
    ]).toEqual(["senior", 5, "master", 90]);
  });

  it("keeps a whole positive pay, capped at 999 thousand", () => {
    expect(
      [40, 1200, 0, -5, 35.5, "40"].map(
        (minPay) => normaliseProfile({ minPay }).minPay,
      ),
    ).toEqual([40, 999, 0, 0, 0, 0]);
  });

  it("keeps up to eight words, trimmed, without empty ones or repeats", () => {
    const words = [
      " naval architect ",
      "",
      "naval architect",
      ...Array.from({ length: 9 }, (_, i) => `w${i}`),
    ];
    const profile = normaliseProfile({ roles: words, noWords: [" agency "] });

    expect(profile.roles).toEqual([
      "naval architect",
      "w0",
      "w1",
      "w2",
      "w3",
      "w4",
      "w5",
      "w6",
    ]);
    expect(profile.noWords).toEqual(["agency"]);
  });

  it("reads the flags as yes or no", () => {
    const profile = normaliseProfile({
      remote: 1,
      payStated: "yes",
      noTemp: 0,
    });

    expect([profile.remote, profile.payStated, profile.noTemp]).toEqual([
      true,
      true,
      false,
    ]);
  });
});

describe("isEmptyProfile", () => {
  it("is empty when nothing is set, however the input came", () => {
    expect(isEmptyProfile({})).toBe(true);
    expect(
      isEmptyProfile({ families: [], level: "expert", roles: [" "] }),
    ).toBe(true);
  });

  it("is not empty with a single thing set", () => {
    expect(isEmptyProfile({ noTemp: true })).toBe(false);
    expect(isEmptyProfile({ countries: ["fo"] })).toBe(false);
  });
});

describe("familyOfSpecialty", () => {
  it("is the first four digits of an ESCO occupation's code", () => {
    expect(familyOfSpecialty("2144.1.14")).toBe("2144");
  });
});
