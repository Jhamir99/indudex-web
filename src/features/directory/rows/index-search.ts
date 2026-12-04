import { type Gazetteer, nameKey, readQuery } from "@/features/offer-pile";

// The Index page's search box (spec FR-4; the legacy's app/lib/index-search.ts, docs/research/index-search.md): what a
// visitor typed, read as the search page's bar reads it (004's readQuery), and the employers and countries that hold
// it, closest first.

// A name in search form: padded with spaces, and run together.
export interface Forms {
  form: string;
  solid: string;
}
// An employer as the search reads it: its name's forms, its place's, and its offers by country.
export interface Searchable extends Forms {
  where?: Forms | null;
  byCountry: Record<string, unknown>;
}
// A search read: the countries it names, its words of two letters or more, and all of them.
export interface IndexSearch {
  named: string[];
  words: string[];
  whole: string[];
}

// A name in the form typed words are compared in: padded, so the start of a word can be told, and run together
// ("thyssenkrupp" finds Thyssen Krupp, "eon" finds E.ON). A country passes all its names.
export function searchForms(...names: unknown[]): Forms {
  const form = names.filter(Boolean).map(nameKey).join(" ");
  return { form: ` ${form} `, solid: form.replace(/ /g, "") };
}

// "siemens españa" is Siemens in Spain; "empresas de Alemania" drops the "de" with the country, as the search bar
// does. `whole`: all of it, single letters and figures too ("Groupe E", "Ae 2").
export function readSearch(
  text: string,
  gazetteer?: Gazetteer | null,
): IndexSearch {
  const read = readQuery(text, gazetteer);
  return {
    named: read.countries,
    words: read.words
      .flatMap((word) => nameKey(word).split(" "))
      .filter(Boolean),
    whole: nameKey(text).split(" ").filter(Boolean),
  };
}

// Every word typed is in the name, anywhere, as the search page finds an advert.
export const holds = (item: Forms, words: readonly string[]): boolean =>
  words.every((word) => item.form.includes(word) || item.solid.includes(word));

// Or in the employer's place (`where`: its town, province and region by all their names): "barcelona" finds the
// employers there, "siemens cataluña" Siemens there.
const inForms = (forms: Forms | null | undefined, word: string): boolean =>
  !!forms && (forms.form.includes(word) || forms.solid.includes(word));
export const holdsHere = (
  item: Searchable,
  words: readonly string[],
): boolean =>
  words.every((word) => inForms(item, word) || inForms(item.where, word));

// How close a name is: 0 the name itself, 1 when every word typed starts a word of it, 2 the rest.
export const closeness = (item: Forms, words: readonly string[]): number =>
  item.form.trim() === words.join(" ")
    ? 0
    : words.every((word) => item.form.includes(` ${word}`))
      ? 1
      : 2;

// And before all, the name typed whole, letter for letter; after the names, the employers found by their place.
export const rank = (
  item: Forms,
  { words, whole }: Pick<IndexSearch, "words" | "whole">,
): number =>
  closeness(item, whole) === 0
    ? -1
    : holds(item, words)
      ? closeness(item, words)
      : 3;

// The employers a search lists: those whose names or places hold its words, with offers (now or before) in one of the
// countries when there are any; and, when the search names countries, those whose names hold all of it wherever their
// offers are: an employer named after a country ("Zimmer Biomet Portugal") may list its offers in another.
export function findEmployers<E extends Searchable>(
  employers: readonly E[],
  { named, words, whole }: IndexSearch,
  ccs: readonly string[] = named,
): E[] {
  const there = (employer: E) => ccs.some((cc) => cc in employer.byCountry);
  const found = employers.filter(
    (employer) =>
      (!ccs.length || there(employer)) && holdsHere(employer, words),
  );
  if (named.length)
    for (const employer of employers)
      if (!there(employer) && holds(employer, whole)) found.push(employer);
  return found;
}
