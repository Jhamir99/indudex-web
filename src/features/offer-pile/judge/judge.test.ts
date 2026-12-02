import { describe, expect, it } from "vitest";
import { normaliseProfile, type ProfileInput } from "@/shared/plate/profile";
import type { Offer } from "../pile/pile-files";
import { fixtureCatalogue } from "../test-fixtures";
import { distanceKm } from "./distance";
import { type JudgedSearch, makeJudge } from "./judge";
import type { Whereabouts } from "./location";

// The legacy's test/gates.test.mjs, its cases of the judge and of places, with reason codes where it checked words.
// Families are ISCO-08 unit groups: 2144 mechanical engineers, 2142 civil engineers, 3151 ships' engineers.

const seniority = fixtureCatalogue("seniority");
const nowhere: Whereabouts = {
  countries: [],
  remote: false,
  places: [],
  km: 100,
};

function judgeOf(input: ProfileInput, where: Partial<Whereabouts> = {}) {
  const profile = normaliseProfile(input);
  const search: JudgedSearch = {
    ...profile,
    ...nowhere,
    countries: profile.countries,
    remote: profile.remote,
    ...where,
  };
  return makeJudge(search, seniority);
}
const offer = (fields: Partial<Offer>): Offer => ({
  id: "o",
  t: "",
  c: "",
  l: "",
  cc: "",
  ci: "",
  d: "",
  u: "https://example.org/1",
  s: "test",
  f: [],
  ...fields,
});
const stageOf = (verdict: ReturnType<ReturnType<typeof judgeOf>>) =>
  verdict.ok ? "OK" : verdict.stage;

describe("the judge (FR-7)", () => {
  const judge = judgeOf({
    families: ["2144", "3151"],
    countries: ["es", "nl"],
    languages: ["en", "es"],
    degrees: ["naval"],
    level: "junior",
    maxYears: 3,
    remote: false,
    roles: ["mooring", "naval architect"],
    vetoes: ["sales"],
    noWords: ["dredging"],
  });
  const base = offer({
    f: ["2144"],
    t: "Naval Architect",
    c: "Damen",
    l: "Gorinchem, Netherlands",
    cc: "nl",
    y: 2,
  });

  it("lets a fitting offer through and stops each misfit at its stage", () => {
    expect(judge(base).ok).toBe(true);
    expect(stageOf(judge({ ...base, f: ["2142"] }))).toBe("FAMILY");
    expect(judge({ ...base, f: ["2142", "3151"] }).ok).toBe(true);
    expect(judge({ ...base, t: "Senior Naval Architect" })).toEqual({
      ok: false,
      stage: "TITLE",
      reason: "blocked-word",
      word: expect.stringMatching(/senior/i),
    });
    expect(judge({ ...base, t: "Sales Engineer Mooring" }).ok).toBe(true);
    expect(
      judge({ ...base, t: "Mooring Engineer, dredging fleet" }),
    ).toMatchObject({
      stage: "TITLE",
      reason: "blocked-word",
      word: "dredging",
    });
    expect(judge({ ...base, t: "Piping Designer" })).toMatchObject({
      stage: "TITLE",
      reason: "no-field-word",
    });
    expect(judge({ ...base, cc: "de" })).toMatchObject({
      stage: "COUNTRY",
      reason: "country-not-chosen",
      cc: "de",
    });
    expect(judge({ ...base, cc: "xx" })).toMatchObject({
      stage: "COUNTRY",
      reason: "remote-not-allowed",
    });
    expect(judge({ ...base, cc: "" }).ok).toBe(true);
    expect(judge({ ...base, cc: "zz" }).ok).toBe(true);
    expect(judge({ ...base, y: 5 })).toEqual({
      ok: false,
      stage: "YEARS",
      reason: "years-over-cap",
      years: 5,
      cap: 3,
    });
    expect(stageOf(judge({ ...base, dg: ["electrical"] }))).toBe("DEGREE");
    expect(judge({ ...base, dg: ["electrical", "naval"] }).ok).toBe(true);
    expect(judge({ ...base, dg: ["engineering-any"] }).ok).toBe(true);
    expect(judge({ ...base, lg: ["nl"] })).toEqual({
      ok: false,
      stage: "LANGUAGE",
      reason: "language-not-spoken",
      languages: ["nl"],
    });
    expect(judge({ ...base, lg: ["en"] }).ok).toBe(true);
  });

  it("reads the fewest years an offer asks against the cap", () => {
    expect([
      judge({ ...base, y: 5, yl: 2 }).ok,
      stageOf(judge({ ...base, y: 5, yl: 4 })),
    ]).toEqual([true, "YEARS"]);
  });

  it("lets everything through an empty profile, and screens degrees and languages only once listed", () => {
    const open = judgeOf({});
    expect(
      open(offer({ f: ["2142"], t: "Senior Site Manager", cc: "de" })).ok,
    ).toBe(true);
    expect([
      open(
        offer({
          f: ["2144"],
          t: "Ingeniero mecánico",
          cc: "es",
          dg: ["mechanical"],
        }),
      ).ok,
      open(
        offer({ f: ["2144"], t: "Ingeniero mecánico", cc: "es", lg: ["es"] }),
      ).ok,
    ]).toEqual([true, true]);
    const spainOnly = judgeOf({ countries: ["es"] });
    expect(
      spainOnly(
        offer({
          f: ["2144"],
          t: "Ingeniero mecánico",
          cc: "es",
          dg: ["mechanical"],
          lg: ["es"],
        }),
      ).ok,
    ).toBe(true);
    const withDegree = judgeOf({ degrees: ["electrical"] });
    expect(
      stageOf(
        withDegree(
          offer({
            f: ["2144"],
            t: "Ingeniero mecánico",
            cc: "es",
            dg: ["mechanical"],
          }),
        ),
      ),
    ).toBe("DEGREE");
  });

  it("narrows a family to the specialties chosen in it", () => {
    const naval = judgeOf({
      families: ["2144", "2142"],
      specialties: ["2144.1.14"],
    });
    expect([
      naval(offer({ f: ["2144"], e: ["2144.1.14"], t: "Naval Architect" })).ok,
      stageOf(
        naval(offer({ f: ["2144"], e: ["2144.1"], t: "Mechanical Engineer" })),
      ),
      stageOf(naval(offer({ f: ["2144"], t: "Werktuigbouwkundige" }))),
    ]).toEqual([true, "FAMILY", "FAMILY"]);
    expect(naval(offer({ f: ["2142"], t: "Site Engineer" })).ok).toBe(true);
  });

  it("keeps the work modes chosen; an offer that states none only for on-site", () => {
    const remote = judgeOf({ modes: ["remote", "hybrid"] });
    const at = (w?: "o" | "h" | "r") =>
      remote(
        offer({
          f: ["2512"],
          t: "Software Engineer",
          cc: "es",
          ...(w ? { w } : {}),
        }),
      );
    expect([at("r").ok, at("h").ok, stageOf(at("o")), stageOf(at())]).toEqual([
      true,
      true,
      "MODE",
      "MODE",
    ]);
    expect([at("o"), at()]).toEqual([
      { ok: false, stage: "MODE", reason: "mode-not-chosen", mode: "o" },
      { ok: false, stage: "MODE", reason: "mode-unstated" },
    ]);
    expect(
      judgeOf({ families: ["2512"] })(
        offer({ f: ["2512"], t: "Software Engineer", w: "o" }),
      ).ok,
    ).toBe(true);
    const onsite = judgeOf({ modes: ["onsite"] });
    expect(
      (["o", undefined, "r"] as const).map(
        (w) =>
          onsite(
            offer({
              f: ["2512"],
              t: "Software Engineer",
              cc: "es",
              ...(w ? { w } : {}),
            }),
          ).ok,
      ),
    ).toEqual([true, true, false]);
  });

  it("keeps a pay range that reaches the minimum, and unstated pay unless only stated pay is wanted", () => {
    const paid = (input: ProfileInput = {}) =>
      judgeOf({ minPay: 45, ...input });
    const at = (judge: ReturnType<typeof judgeOf>, fields: Partial<Offer>) =>
      judge(
        offer({ f: ["2512"], t: "Software Engineer", cc: "es", ...fields }),
      );
    expect([
      at(paid(), { p: [40000, 50000, "EUR", "y"], pa: 50000 }).ok,
      at(paid(), { p: [3000, 3500, "EUR", "m"], pa: 42000 }),
      at(paid(), {}).ok,
    ]).toEqual([
      true,
      {
        ok: false,
        stage: "PAY",
        reason: "pay-under-minimum",
        yearlyEur: 42000,
      },
      true,
    ]);
    expect([
      stageOf(at(paid({ payStated: true }), {})),
      at(paid({ payStated: true }), { p: [20, 25, "EUR", "h"] }).ok,
    ]).toEqual(["PAY", true]);
  });

  it("hides temporary contracts when asked, and keeps an offer that states none", () => {
    const judge = judgeOf({ noTemp: true });
    const at = (ct?: string) =>
      judge(
        offer({ f: ["2144"], t: "Engineer", cc: "es", ...(ct ? { ct } : {}) }),
      );
    expect([
      stageOf(at("t6")),
      stageOf(at("eo")),
      at("i").ok,
      at("p").ok,
      at().ok,
    ]).toEqual(["CONTRACT", "CONTRACT", true, true, true]);
  });
});

describe("where an offer must be (FR-8)", () => {
  // Barcelona and 25 km: Cornellà (7 km) and Rubí (17 km) are in, Manresa (47 km) and Madrid are not, and neither is
  // a Spanish offer the map could not place; another country chosen keeps all of its offers.
  const barcelona = { name: "Barcelona", cc: "es", lat: 41.39, lon: 2.16 };
  const judge = judgeOf(
    { countries: ["nl"] },
    { places: [barcelona], km: 25, countries: ["nl"] },
  );
  const at = (cc: string, g?: [number, number]) =>
    judge(offer({ f: ["2144"], t: "Ingeniero", cc, ...(g ? { g } : {}) }));

  it("is within the distance of a town typed, or in another country chosen", () => {
    expect([
      at("es", [41.35, 2.08]).ok,
      at("es", [41.49, 2.03]).ok,
      stageOf(at("es", [41.73, 1.83])),
      stageOf(at("es", [40.42, -3.7])),
    ]).toEqual([true, true, "PLACE", "PLACE"]);
    expect(at("es", [41.73, 1.83])).toEqual({
      ok: false,
      stage: "PLACE",
      reason: "too-far",
      km: 25,
      places: ["Barcelona"],
    });
    expect([at("es"), at("nl", [52.01, 4.36]).ok]).toEqual([
      { ok: false, stage: "PLACE", reason: "not-on-map" },
      true,
    ]);
    expect(
      Math.abs(distanceKm([48.86, 2.35], [51.51, -0.13]) - 344),
    ).toBeLessThan(2);
  });

  it("reads Vigo's three cases: Spain and Vigo, France and Vigo, Vigo alone", () => {
    const vigo = { name: "Vigo", cc: "es", lat: 42.24, lon: -8.72 };
    const valenca: [number, number] = [42.03, -8.63]; // Portugal, 24 km
    const madrid: [number, number] = [40.42, -3.7];
    const paris: [number, number] = [48.86, 2.35];
    const where = (countries: string[]) =>
      judgeOf({ countries }, { places: [vigo], km: 50, countries });
    const spainAndVigo = where(["es"]);
    const franceAndVigo = where(["fr"]);
    const vigoAlone = where([]);
    const ok = (
      judge: ReturnType<typeof judgeOf>,
      cc: string,
      g: [number, number],
    ) => judge(offer({ f: ["2144"], t: "Ingeniero", cc, g })).ok;
    expect([
      ok(spainAndVigo, "es", madrid),
      ok(spainAndVigo, "pt", valenca),
    ]).toEqual([false, true]);
    expect([
      ok(franceAndVigo, "fr", paris),
      ok(franceAndVigo, "es", madrid),
      ok(franceAndVigo, "es", [42.23, -8.7]),
    ]).toEqual([true, false, true]);
    expect([ok(vigoAlone, "pt", valenca), ok(vigoAlone, "es", madrid)]).toEqual(
      [true, false],
    );
  });

  it("finds a campaign by any of its towns, and a place named in the title or by the employer", () => {
    const vigo = { name: "Vigo", cc: "es", lat: 42.24, lon: -8.72 };
    const judge = judgeOf({ countries: [] }, { places: [vigo], km: 25 });
    expect(
      judge(
        offer({
          f: ["2144"],
          t: "Técnico",
          cc: "es",
          g: [40.42, -3.7],
          m: [["Vigo", 42.24, -8.72]],
        }),
      ).ok,
    ).toBe(true);
    const zurich = { name: "Zurich", cc: "ch", lat: 47.37, lon: 8.54 };
    const insurance = judgeOf({}, { places: [zurich], km: 25 });
    expect(
      insurance(
        offer({
          f: ["2144"],
          t: "Engineer",
          c: "Zurich Insurance",
          cc: "es",
          g: [40.42, -3.7],
        }),
      ).ok,
    ).toBe(true);
  });

  it("asks for remote offers only when remote work is chosen alone", () => {
    const remoteOnly = judgeOf({ remote: true });
    expect(remoteOnly(offer({ f: ["2144"], t: "Engineer", cc: "xx" })).ok).toBe(
      true,
    );
    expect(remoteOnly(offer({ f: ["2144"], t: "Engineer", cc: "es" }))).toEqual(
      {
        ok: false,
        stage: "COUNTRY",
        reason: "only-remote-chosen",
      },
    );
  });
});
