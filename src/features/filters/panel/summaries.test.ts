import { describe, expect, it } from "vitest";
import { normaliseProfile } from "@/shared/plate/profile";
import { echo, testPile } from "../test-pile";
import { listed, setSections, summaries } from "./summaries";

const { catalogues } = testPile();
const context = (locale = "es") => ({
  catalogues,
  locale,
  t: echo,
  areaNames: [],
  rolesText: "",
  noWordsText: "",
});

describe("what the sections say (FR-5)", () => {
  it("counts the sections with something set", () => {
    expect(setSections(normaliseProfile({})).size).toBe(0);
    expect([
      ...setSections(
        normaliseProfile({
          countries: ["es"],
          families: ["2144"],
          maxYears: 3,
          minPay: 40,
          noTemp: true,
        }),
      ),
    ]).toEqual(["places", "occupations", "level", "contract", "pay"]);
    expect([
      ...setSections(normaliseProfile({ remote: true, level: "senior" })),
    ]).toEqual(["places", "level"]);
  });

  it("says two names, then how many more", () => {
    expect(listed(["a", "b"], echo)).toBe("a, b");
    expect(listed(["a", "b", "c", "d"], echo)).toBe(
      "andMore(list=a, b,count=2)",
    );
  });

  it("names what is set in the page's language", () => {
    const said = summaries(
      normaliseProfile({
        countries: ["es", "de"],
        remote: true,
        families: ["2141"],
        level: "senior",
        maxYears: 5,
        languages: ["de"],
        degrees: ["mechanical"],
        posted: 7,
        modes: ["hybrid"],
        noTemp: true,
        minPay: 45,
        payStated: true,
      }),
      {
        ...context(),
        areaNames: ["Cataluña"],
        rolesText: "naval architect,  mooring ",
        noWordsText: "",
      },
    );
    expect(said).toEqual({
      places: "andMore(list=España, Alemania,count=2)",
      occupations: "Industriales y de producción",
      level: "Sénior, upToYears(years=years(count=5))",
      languages: "alemán",
      degrees: "Mecánica",
      roles: "naval architect,  mooring",
      posted: "lastDays(count=7)",
      mode: "hybrid",
      contract: "hideTemporary",
      pay: "payStatedShort, salaryShort(count=45)",
      exclude: "",
    });
    expect(summaries(normaliseProfile({ posted: 1 }), context()).posted).toBe(
      "lastDay",
    );
  });
});
