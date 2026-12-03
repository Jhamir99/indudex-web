import type { NarrowStage, Stage, Stop } from "@/features/offer-pile";

// Why an offer was left out, in words (spec FR-9): each of 004's reason codes to its message in `Reasons`, with its
// values worded (a country's name, the places joined by "or", the languages by "and", the pay in euros), and each
// stage to its name in `Stages`. The records are typed by 004's union, so a code without words does not compile.

export type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

type Reason = Stop["reason"];
export const REASON_KEYS: Record<Reason, string> = {
  "outside-families": "outsideFamilies",
  "outside-specialties": "outsideSpecialties",
  "no-field-word": "noFieldWord",
  "field-word-in-place": "fieldWordInPlace",
  "blocked-word": "blockedWord",
  "does-not-fit": "doesNotFit",
  "only-remote-chosen": "onlyRemoteChosen",
  "remote-not-allowed": "remoteNotAllowed",
  "country-not-chosen": "countryNotChosen",
  "too-far": "tooFar",
  "not-on-map": "notOnMap",
  "mode-not-chosen": "modeOnsite",
  "mode-unstated": "modeUnstated",
  "pay-unstated": "payUnstated",
  "pay-under-minimum": "payUnderMinimum",
  temporary: "temporary",
  "years-over-cap": "yearsOverCap",
  "degree-not-held": "degreeNotHeld",
  "language-not-spoken": "languageNotSpoken",
};
const MODE_KEYS = {
  o: "modeOnsite",
  h: "modeHybrid",
  r: "modeRemote",
} as const;

export const STAGE_KEYS: Record<Stage | NarrowStage, string> = {
  FAMILY: "FAMILY",
  TITLE: "TITLE",
  COUNTRY: "COUNTRY",
  PLACE: "PLACE",
  MODE: "MODE",
  PAY: "PAY",
  YEARS: "YEARS",
  CONTRACT: "CONTRACT",
  DEGREE: "DEGREE",
  LANGUAGE: "LANGUAGE",
  REGION: "REGION",
  POSTED: "POSTED",
  WORDS: "WORDS",
};

export type ReasonNames = {
  locale: string;
  // "or" and "and" between names, in the page's language.
  or: string;
  and: string;
  country: (cc: string) => string;
  degree: (id: string) => string;
  language: (code: string) => string;
};

export function reasonText(
  stop: Stop,
  t: Translate,
  names: ReasonNames,
): string {
  switch (stop.reason) {
    case "blocked-word":
      return t("blockedWord", { word: stop.word });
    case "country-not-chosen":
      return t("countryNotChosen", { country: names.country(stop.cc) });
    case "too-far":
      return t("tooFar", { km: stop.km, places: stop.places.join(names.or) });
    case "mode-not-chosen":
      return t(MODE_KEYS[stop.mode]);
    case "pay-under-minimum":
      return t("payUnderMinimum", {
        pay: new Intl.NumberFormat(names.locale, {
          style: "currency",
          currency: "EUR",
          maximumFractionDigits: 0,
          useGrouping: "always",
        }).format(stop.yearlyEur),
      });
    case "years-over-cap":
      return t("yearsOverCap", { years: stop.years, cap: stop.cap });
    case "degree-not-held":
      return t("degreeNotHeld", {
        list: stop.degrees.map(names.degree).join(names.or),
      });
    case "language-not-spoken":
      return t("languageNotSpoken", {
        list: stop.languages.map(names.language).join(names.and),
      });
    default:
      return t(REASON_KEYS[stop.reason]);
  }
}
