import type { Profile } from "@/shared/plate/profile";
import { buildTitleFilter } from "../argus/filters";
import type { Offer, Seniority } from "../pile/pile-files";
import { isTemporary } from "./contract";
import { type LocationStop, makeLocation, type Whereabouts } from "./location";
import { MODE_LETTER } from "./work-modes";

// From a profile to a judge (FR-7; the legacy's makeJudge in app/lib/gates.ts): for one offer, whether it reaches the
// list and, when not, the stage that stopped it and why, in the legacy's order. The reasons are codes with their
// values; the words a visitor reads are 006's.

export type Stop =
  | { stage: "FAMILY"; reason: "outside-families" | "outside-specialties" }
  | {
      stage: "TITLE";
      reason: "no-field-word" | "field-word-in-place" | "does-not-fit";
    }
  | { stage: "TITLE"; reason: "blocked-word"; word: string }
  | LocationStop
  | { stage: "MODE"; reason: "mode-not-chosen"; mode: "o" | "h" | "r" }
  | { stage: "MODE"; reason: "mode-unstated" }
  | { stage: "PAY"; reason: "pay-unstated" }
  | { stage: "PAY"; reason: "pay-under-minimum"; yearlyEur: number }
  | { stage: "CONTRACT"; reason: "temporary" }
  | { stage: "YEARS"; reason: "years-over-cap"; years: number; cap: number }
  | { stage: "DEGREE"; reason: "degree-not-held"; degrees: string[] }
  | { stage: "LANGUAGE"; reason: "language-not-spoken"; languages: string[] };
export type Stage = Stop["stage"];
export type Verdict = { ok: true } | ({ ok: false } & Stop);

// The search a judge is made for: the plate's filters and where the search looks (the countries the plate chose and
// those typed, so they are Whereabouts', not the plate's).
export type JudgedSearch = Omit<Profile, "countries" | "remote"> & Whereabouts;

// An offer that asks for "an engineering degree" is satisfied by any engineering degree.
export const ANY_ENGINEERING = "engineering-any";
const ENGINEERING_DEGREES = new Set([
  "mechanical",
  "electrical",
  "electronics-telecom",
  "civil",
  "industrial",
  "chemical",
  "aerospace",
  "naval",
  "mining-metallurgy",
  "materials",
  "environmental",
  "energy",
  "automation-mechatronics",
  ANY_ENGINEERING,
]);

// Argus explains in English; the stage keeps what its sentence says, as a code.
function titleStop(explanation: string | null): Stop {
  if (explanation === "the title has no keyword from your field")
    return { stage: "TITLE", reason: "no-field-word" };
  if (
    explanation ===
    "the title's only keyword from your field is part of its place name"
  )
    return { stage: "TITLE", reason: "field-word-in-place" };
  const blocked = /^the title has the blocked word "(.*)"$/.exec(
    explanation ?? "",
  );
  if (blocked?.[1] !== undefined)
    return { stage: "TITLE", reason: "blocked-word", word: blocked[1] };
  return { stage: "TITLE", reason: "does-not-fit" };
}

// Specialties chosen inside a family, by family: "2144" → the ESCO occupations picked in it.
function byFamily(specialties: readonly string[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const code of specialties) {
    const family = code.slice(0, 4);
    out.set(family, [...(out.get(family) ?? []), code]);
  }
  return out;
}

export function makeJudge(
  search: JudgedSearch,
  seniority: Pick<Seniority, "levels">,
): (offer: Offer) => Verdict {
  const levelWords =
    seniority.levels.find((level) => level.id === search.level)?.negatives ??
    [];
  // The words to avoid are the visitor's own and the level's. The ready-made deal-breaker chips an older plate may
  // carry (`vetoes`) are read but no longer applied: one word cut good offers (the legacy's rule).
  const negative = [...new Set([...levelWords, ...search.noWords])];
  // With no roles named, the positive list is empty and Argus lets every title through that test.
  const title = buildTitleFilter({ positive: [...search.roles], negative });
  const families = new Set(search.families);
  const specialties = byFamily(search.specialties);
  // Work modes chosen keep the offers that state one of them; one that states none stays when on-site is chosen
  // (most are on site), and is left out of remote and hybrid alone.
  const modes = new Set(search.modes.map((mode) => MODE_LETTER[mode]));
  const minPayEur = search.minPay * 1000;
  const inSpecialty = (offer: Offer) =>
    offer.f.some(
      (family) =>
        families.has(family) &&
        (!specialties.has(family) ||
          (offer.e ?? []).some((code) =>
            specialties.get(family)?.includes(code),
          )),
    );
  const location = makeLocation(search);
  const languages = new Set(search.languages);
  const degrees = new Set(search.degrees);
  const holdsEngineering = [...degrees].some((degree) =>
    ENGINEERING_DEGREES.has(degree),
  );
  const no = (stop: Stop): Verdict => ({ ok: false, ...stop });

  return function judge(offer) {
    if (families.size && !offer.f.some((family) => families.has(family)))
      return no({ stage: "FAMILY", reason: "outside-families" });
    if (specialties.size && !inSpecialty(offer))
      return no({ stage: "FAMILY", reason: "outside-specialties" });
    if (!title(offer.t, offer.l))
      return no(titleStop(title.explain(offer.t, offer.l)));
    const where = location(offer);
    if (where) return no(where);
    if (modes.size && !(offer.w ? modes.has(offer.w) : modes.has("o")))
      return no(
        offer.w
          ? { stage: "MODE", reason: "mode-not-chosen", mode: offer.w }
          : { stage: "MODE", reason: "mode-unstated" },
      );
    if (search.payStated && !offer.p)
      return no({ stage: "PAY", reason: "pay-unstated" });
    if (search.noTemp && isTemporary(offer.ct))
      return no({ stage: "CONTRACT", reason: "temporary" });
    // A range that reaches the minimum is kept, as Google's job search does; no pay stated stays.
    if (minPayEur && offer.pa && offer.pa < minPayEur)
      return no({
        stage: "PAY",
        reason: "pay-under-minimum",
        yearlyEur: offer.pa,
      });
    // The cap reads the fewest years an offer asks, so one that also asks less is kept.
    const years = offer.yl || offer.y || 0;
    if (search.maxYears && years > search.maxYears)
      return no({
        stage: "YEARS",
        reason: "years-over-cap",
        years,
        cap: search.maxYears,
      });
    // Degrees and languages screen only when the visitor listed some: left empty, the question was not asked.
    if (degrees.size && offer.dg?.length) {
      const holds = offer.dg.some(
        (degree) =>
          degrees.has(degree) ||
          (degree === ANY_ENGINEERING && holdsEngineering),
      );
      if (!holds)
        return no({
          stage: "DEGREE",
          reason: "degree-not-held",
          degrees: offer.dg,
        });
    }
    if (languages.size && offer.lg?.length) {
      const missing = offer.lg.filter((language) => !languages.has(language));
      if (missing.length)
        return no({
          stage: "LANGUAGE",
          reason: "language-not-spoken",
          languages: missing,
        });
    }
    return { ok: true };
  };
}
