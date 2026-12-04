import { inChosen, isAreaPlace } from "@/shared/places/areas";
import type { CompanyRow } from "./companies";
import { findEmployers, type Forms, holds, rank } from "./index-search";

// The Index's lists from what is chosen (spec FR-2 to FR-5; the legacy's features/directory/list.ts): pure, apart
// from the page, so it can be read and tested alone.

export type View = "countries" | "companies";
export type Sort = "count" | "name";
export type Query = { named: string[]; words: string[]; whole: string[] };
export type CountryRow = Forms & {
  cc: string;
  name: string;
  count: number;
  at: number;
};
export type Row = CountryRow | CompanyRow;
export const isCountry = (row: Row): row is CountryRow => "cc" in row;

// A to Z by the first letter or figure, past any bracket or dash a name starts with, worked out once when the lists
// arrive (`at`): typing then compares numbers.
export function alphabetise<T extends { name: string; at: number }>(
  list: T[],
  lang: string,
): T[] {
  const collator = new Intl.Collator(lang, {
    sensitivity: "base",
    numeric: true,
  });
  const keys = list.map((item) => item.name.replace(/^[^\p{L}\p{N}]+/u, ""));
  [...keys.keys()]
    .sort((a, b) => collator.compare(keys[a] as string, keys[b] as string))
    .forEach((i, at) => {
      (list[i] as T).at = at;
    });
  return list;
}

// The rows of a view, in order. An employer counts its offers in the places chosen, and one with none there today but
// some before, or a register's company there, shows 0; one found by its name alone counts all its offers. A search
// that names countries shows those countries; any other, the countries with a name that holds its words. While
// searching, the closest names come first, each group in the order chosen.
export function listFor({
  view,
  sort,
  query,
  chosen,
  chosenAreas,
  countries,
  companies,
  placeText,
  countryName,
  areaName,
}: {
  view: View;
  sort: Sort;
  query: Query;
  chosen: readonly string[];
  chosenAreas: readonly string[];
  countries: readonly CountryRow[];
  companies: readonly CompanyRow[];
  placeText: (town: string, code: string) => string;
  countryName: (cc: string) => string;
  areaName: (code: string) => string;
}): Row[] {
  let rows: Row[];
  if (view === "countries")
    rows = query.named.length
      ? countries.filter((c) => query.named.includes(c.cc))
      : countries.filter((c) => holds(c, query.words));
  else if (!chosen.length) rows = findEmployers(companies, query, chosen);
  else
    rows = findEmployers(companies, query, chosen).flatMap((c) => {
      const there = Object.entries(c.places).filter(([at]) =>
        inChosen(at, chosen, chosenAreas),
      );
      if (!there.length)
        return query.named.length && holds(c, query.whole) ? [c] : [];
      // An employer whose own town lies outside the places chosen is said by the one of them where it has most offers
      // (TECDATA, of Madrid, is said by Barcelona when Barcelona is chosen), on its row and its panel.
      const at =
        c.code && inChosen(c.code, chosen, chosenAreas)
          ? ""
          : there.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
      const said: PropertyDescriptorMap = at
        ? {
            note: {
              value: [
                c.kind,
                isAreaPlace(at)
                  ? placeText(areaName(at), at)
                  : countryName(at.toLowerCase()),
              ]
                .filter(Boolean)
                .join(" · "),
            },
            town: { value: "" },
          }
        : {};
      // The row narrowed: a new object whose prototype is the whole row, so it reads its name, places and search forms
      // (and their cache) from it, with its own count, note and town over them.
      return [
        Object.create(c, {
          there: { value: true },
          count: { value: there.reduce((n, [, k]) => n + k, 0) },
          total: { value: c.count },
          ...said,
        }) as CompanyRow,
      ];
    });
  const order = (a: Row, b: Row) =>
    (sort === "name" ? 0 : b.count - a.count) || a.at - b.at;
  if (!query.whole.length) return [...rows].sort(order);
  const close = new Map(rows.map((item) => [item, rank(item, query)]));
  return [...rows].sort(
    (a, b) => (close.get(a) ?? 0) - (close.get(b) ?? 0) || order(a, b),
  );
}
