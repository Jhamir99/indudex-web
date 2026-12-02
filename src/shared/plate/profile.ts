// The visitor's search profile, as a plate carries it, and the rules that
// put any input right. Ported from the legacy's app/lib/codec.ts
// (JustJans/indudex@9fba678): the same fields, value lists and rules, so a
// profile normalised here is the legacy's.

// The plate's format version. 6 (2026-11-15): room for 24 languages, for
// Catalan, the 17th. The history is in docs/plate-format.md.
export const PROFILE_VERSION = 6;

// Each list is a field of the plate: its order is part of the format.
export const LEVELS = ["any", "junior", "mid", "senior"] as const; // 2 bits
export const MAX_YEARS_STEPS = [null, 1, 2, 3, 5, 7, 10, 15] as const; // 3 bits
export const HIGHEST = ["none", "bachelor", "master", "phd"] as const; // 2 bits
// Posted within n days; 0 = any time.
export const POSTED_STEPS = [0, 1, 3, 7, 30, 90] as const; // 3 bits
export const MODES = ["onsite", "hybrid", "remote"] as const; // 3 bits
// Around a town, as job sites offer it; a town that names none gets PLACE_KM.
export const RADIUS_KM = [5, 10, 25, 50, 100] as const;
export const PLACE_KM = 25;

// At most 8 role words and 8 deal-breaker words, each cut to 24 bytes in the
// plate; a town's name to 60 bytes; the pay in thousands of euros a year.
export const MAX_WORDS = 8;
export const MAX_WORD_BYTES = 24;
export const MAX_PLACE_BYTES = 60;
export const MAX_PAY_THOUSANDS = 999;

export type Level = (typeof LEVELS)[number];
export type MaxYears = (typeof MAX_YEARS_STEPS)[number];
export type Highest = (typeof HIGHEST)[number];
export type Posted = (typeof POSTED_STEPS)[number];
export type Mode = (typeof MODES)[number];
export type RadiusKm = (typeof RADIUS_KM)[number];

// A town and the distance around it the visitor searches within.
export type Place = {
  cc: string;
  name: string;
  lat: number;
  lon: number;
  km: RadiusKm;
};

export type Profile = {
  v: number;
  families: string[];
  specialties: string[];
  // In the visitor's order of preference.
  countries: string[];
  place: Place | null;
  languages: string[];
  degrees: string[];
  level: Level;
  maxYears: MaxYears;
  highest: Highest;
  // Offers with no fixed country (remote) are fine.
  remote: boolean;
  posted: Posted;
  modes: Mode[];
  minPay: number;
  // Only offers that state pay.
  payStated: boolean;
  // Hide temporary contracts.
  noTemp: boolean;
  roles: string[];
  vetoes: string[];
  noWords: string[];
};

// Whatever came in as a profile: any field may be missing or out of its list.
export type ProfileInput = {
  [K in Exclude<keyof Profile, "place">]?: unknown;
} & {
  families?: readonly string[];
  specialties?: readonly string[];
  countries?: readonly string[];
  languages?: readonly string[];
  degrees?: readonly string[];
  vetoes?: readonly string[];
  modes?: readonly unknown[];
  roles?: readonly unknown[];
  noWords?: readonly unknown[];
  place?: { [K in keyof Place]?: unknown } | null;
};

// The value when it is one of the list's, else the default.
function oneOf<T>(list: readonly T[], value: unknown, otherwise: T): T {
  return list.includes(value as T) ? (value as T) : otherwise;
}

// A set: no repeats, sorted (its order carries no meaning, and a plate reads
// it back in catalogue order anyway).
function sorted<T extends string>(list: readonly T[] | undefined): T[] {
  return [...new Set(list || [])].sort();
}

// Words as typed: trimmed, no empty ones, no repeats, at most MAX_WORDS.
function cleanWords(list: readonly unknown[] | undefined): string[] {
  return [
    ...new Set((list || []).map((word) => String(word).trim()).filter(Boolean)),
  ].slice(0, MAX_WORDS);
}

// An ESCO occupation's code starts with its family's: "2144.1.14" (a naval
// architect) is a mechanical engineer, 2144.
export function familyOfSpecialty(code: unknown): string {
  return String(code).slice(0, 4);
}

// A town needs a country code, a name, and a place on the globe; its
// coordinates are kept to hundredths of a degree, as the plate holds them.
function validPlace(place: ProfileInput["place"]): Place | null {
  if (
    !place ||
    !/^[a-z]{2}$/.test(String(place.cc)) ||
    !String(place.name || "").trim() ||
    !(Math.abs(Number(place.lat)) <= 90) ||
    !(Math.abs(Number(place.lon)) <= 180)
  ) {
    return null;
  }
  return {
    cc: String(place.cc),
    name: String(place.name).trim(),
    lat: Math.round(Number(place.lat) * 100) / 100,
    lon: Math.round(Number(place.lon) * 100) / 100,
    km: oneOf(RADIUS_KM, place.km, PLACE_KM),
  };
}

// A complete, tidy profile from whatever came in. A specialty brings its
// family and a town its country; countries keep their order (the priority).
export function normaliseProfile(input: ProfileInput = {}): Profile {
  const specialties = sorted(input.specialties);
  const place = validPlace(input.place);
  const minPay = input.minPay;
  return {
    v: PROFILE_VERSION,
    families: sorted([
      ...(input.families || []),
      ...specialties.map(familyOfSpecialty),
    ]),
    specialties,
    countries: [
      ...new Set([...(input.countries || []), ...(place ? [place.cc] : [])]),
    ],
    place,
    languages: sorted(input.languages),
    degrees: sorted(input.degrees),
    level: oneOf(LEVELS, input.level, "any"),
    maxYears: oneOf(MAX_YEARS_STEPS, input.maxYears, null),
    highest: oneOf(HIGHEST, input.highest, "none"),
    remote: !!input.remote,
    posted: oneOf(POSTED_STEPS, input.posted, 0),
    modes: sorted(
      (input.modes || []).filter((mode): mode is Mode =>
        (MODES as readonly unknown[]).includes(mode),
      ),
    ),
    minPay:
      typeof minPay === "number" && Number.isInteger(minPay) && minPay > 0
        ? Math.min(minPay, MAX_PAY_THOUSANDS)
        : 0,
    payStated: !!input.payStated,
    noTemp: !!input.noTemp,
    roles: cleanWords(input.roles),
    vetoes: sorted(input.vetoes),
    noWords: cleanWords(input.noWords),
  };
}

const EMPTY = JSON.stringify(normaliseProfile({}));

// Nothing set at all: the page shows its front instead of a list.
export function isEmptyProfile(input: ProfileInput): boolean {
  return JSON.stringify(normaliseProfile(input)) === EMPTY;
}
