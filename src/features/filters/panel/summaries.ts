import type { Catalogues } from "@/features/offer-pile";
import type { Profile } from "@/shared/plate/profile";
import { countryName, labelOf, languageName } from "@/shared/labels";

// What each folded section says it has set, and which sections have something set (the Filters button counts them):
// the legacy's activeGroups and section values (FilterPanel.tsx), spec FR-5.

export const SECTIONS = [
  "places",
  "occupations",
  "level",
  "languages",
  "degrees",
  "roles",
  "posted",
  "mode",
  "contract",
  "pay",
  "exclude",
] as const;
export type Section = (typeof SECTIONS)[number];

// The panel's words, by their key in messages' `Filters`.
export type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

export function setSections(profile: Profile): Set<Section> {
  const on: Record<Section, unknown> = {
    places: profile.countries.length || profile.remote,
    occupations: profile.families.length,
    level: profile.level !== "any" || profile.maxYears,
    languages: profile.languages.length,
    degrees: profile.degrees.length,
    roles: profile.roles.length,
    posted: profile.posted,
    mode: profile.modes.length,
    contract: profile.noTemp,
    pay: profile.minPay || profile.payStated,
    exclude: profile.noWords.length,
  };
  return new Set(SECTIONS.filter((section) => on[section]));
}

// Two names, then "and 3 more".
export const listed = (said: readonly string[], t: Translate): string =>
  said.length > 2
    ? t("andMore", {
        list: said.slice(0, 2).join(", "),
        count: said.length - 2,
      })
    : said.join(", ");

export type SummaryContext = {
  catalogues: Catalogues;
  locale: string;
  t: Translate;
  // The names of the regions and provinces chosen, as the lists show them.
  areaNames: readonly string[];
  // The two lists of words as typed.
  rolesText: string;
  noWordsText: string;
};

const MODE_KEYS = {
  onsite: "onsite",
  hybrid: "hybrid",
  remote: "remoteWork",
} as const;

export function summaries(
  profile: Profile,
  context: SummaryContext,
): Record<Section, string> {
  const { catalogues, locale, t } = context;
  const find = <Entry extends { label: string }>(
    entries: readonly Entry[],
    match: (entry: Entry) => boolean,
  ) => entries.find(match);
  const family = (id: string) => {
    const entry = find(catalogues.families.families, (f) => f.id === id);
    return entry ? labelOf(entry, locale) : id;
  };
  const degree = (id: string) => {
    const entry = find(catalogues.degrees.degrees, (d) => d.id === id);
    return entry ? labelOf(entry, locale) : id;
  };
  const level = find(
    catalogues.seniority.levels,
    (l) => l.id === profile.level,
  );
  return {
    places: listed(
      [
        ...profile.countries.map((cc) => countryName(cc, locale)),
        ...(profile.remote ? [t("remote")] : []),
        ...context.areaNames,
      ],
      t,
    ),
    occupations: listed(profile.families.map(family), t),
    level: listed(
      [
        ...(profile.level !== "any" && level ? [labelOf(level, locale)] : []),
        ...(profile.maxYears
          ? [t("upToYears", { years: t("years", { count: profile.maxYears }) })]
          : []),
      ],
      t,
    ),
    languages: listed(
      profile.languages.map((code) => languageName(code, locale)),
      t,
    ),
    degrees: listed(profile.degrees.map(degree), t),
    roles: context.rolesText.trim(),
    posted: profile.posted
      ? profile.posted === 1
        ? t("lastDay")
        : t("lastDays", { count: profile.posted })
      : "",
    mode: listed(
      profile.modes.map((mode) => t(MODE_KEYS[mode])),
      t,
    ),
    contract: profile.noTemp ? t("hideTemporary") : "",
    pay: listed(
      [
        ...(profile.payStated ? [t("payStatedShort")] : []),
        ...(profile.minPay
          ? [t("salaryShort", { count: profile.minPay })]
          : []),
      ],
      t,
    ),
    exclude: context.noWordsText.trim(),
  };
}
