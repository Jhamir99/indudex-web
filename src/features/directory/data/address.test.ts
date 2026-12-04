import { describe, expect, it } from "vitest";
import { employerAddress, readAddress, writeAddress } from "./address";

// The Index's address (the legacy's directory.test.ts address cases, and writing them back).

describe("the Index's address", () => {
  it("reads the view, the countries and the areas, and leaves out what is not one", () => {
    expect(readAddress("#companies/es,fr/ES51")).toEqual({
      view: "companies",
      countries: ["es", "fr"],
      areas: ["ES51"],
      employer: "",
    });
    expect(readAddress("#companies/ES,xx1/ES5!")).toEqual({
      view: "companies",
      countries: [],
      areas: [],
      employer: "",
    });
    expect(readAddress("")).toEqual({
      view: "countries",
      countries: [],
      areas: [],
      employer: "",
    });
  });

  it("opens the employer an offer asked for, and nothing for a name that does not decode", () => {
    expect(readAddress("#employer/Siemens%20AG")).toEqual({
      view: "companies",
      countries: [],
      areas: [],
      employer: "Siemens AG",
    });
    expect(readAddress("#employer/%E0%A4%A").employer).toBe("");
  });

  it("writes each choice back as it reads it", () => {
    for (const asked of [
      { view: "companies", countries: ["es", "fr"], areas: ["ES51"] },
      { view: "companies", countries: ["no"], areas: [] },
      { view: "companies", countries: [], areas: [] },
      { view: "countries", countries: ["de"], areas: [] },
    ] as const) {
      const hash = writeAddress({
        ...asked,
        countries: [...asked.countries],
        areas: [...asked.areas],
      });
      expect(readAddress(hash)).toEqual({ ...asked, employer: "" });
    }
    expect(writeAddress({ view: "countries", countries: [], areas: [] })).toBe(
      "",
    );
    expect(
      writeAddress({ view: "companies", countries: ["es"], areas: [] }),
    ).toBe("#companies/es");
    expect(
      readAddress(employerAddress("Bürkert & Co / Ingeniería")).employer,
    ).toBe("Bürkert & Co / Ingeniería");
  });
});
