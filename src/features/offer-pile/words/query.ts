import type AhoCorasick from "modern-ahocorasick";
import type { Countries, Places } from "../pile/pile-files";
import { distanceKm } from "../judge/distance";
import { nameKey, nameKeys } from "./name-key";
import { wordsOf } from "./words";

// The search bar's reading of what a visitor typed (FR-13; the legacy's app/lib/query.ts): the towns and countries
// named in it, which become the search's places, and the words left, matched as before. Query tagging done with a
// dictionary: the towns with offers under every name places.json gives them, and the countries under theirs, found
// with Aho–Corasick, the longest name first. The word lists are the legacy's, copied by a script.

// What a name in the gazetteer stands for: a town with its offers, or a country.
export type Town = {
  kind: "town";
  name: string;
  cc: string;
  lat: number;
  lon: number;
  n: number;
};
type Country = { kind: "country"; cc: string };
type Entry = Town | Country;

// The towns and countries by name, ready for reading queries (compileGazetteer).
export type Gazetteer = {
  entries: Map<string, Entry[]>;
  // The towns each name is the main name of, not one of its names in another language.
  own: Map<string, Set<Entry>>;
  towns: Town[];
  ambiguous: Set<string>;
  matcher: AhoCorasick;
};

// A query read: the words left, the words that named places, the places, and their names in name form.
export type Reading = {
  words: string[];
  placeWords: string[];
  towns: Pick<Town, "name" | "cc" | "lat" | "lon">[];
  countries: string[];
  said: string[];
};
export type CountryNames = { iso: string; names: string[] };

// Words that point at a place ("in Nice", "cerca de León", "bei München"): after one, even a name the pile mostly uses
// as a word ("Orange") is read as the town.
const CUES = new Set([
  "in",
  "en",
  "near",
  "nearby",
  "around",
  "cerca",
  "bei",
  "nahe",
  "nara",
  "naer",
  "nabij",
  "vicino",
  "presso",
  "perto",
  "pres",
  "autour",
  "dans",
]);
// Words between a place and the rest ("Barcelona y Girona", "cerca de Vigo"): they go with the place.
const LINKS = new Set([
  "and",
  "or",
  "y",
  "o",
  "e",
  "i",
  "a",
  "und",
  "oder",
  "et",
  "ou",
  "og",
  "och",
  "eller",
  "of",
  "to",
  "the",
  "de",
  "del",
  "la",
  "le",
  "les",
  "di",
  "da",
  "do",
  "von",
  "zu",
  "im",
  "am",
  "um",
  "al",
  "au",
  "w",
]);
// "Vigo y alrededores", "Bergen og omegn": the surroundings, said after the place.
const AROUND = new Set([
  "alrededores",
  "surroundings",
  "environs",
  "umgebung",
  "umkreis",
  "omgeving",
  "omegn",
  "dintorni",
  "arredores",
  "omgivelser",
  "omgivningar",
]);

// The languages the legacy named countries in, from the browser's own Intl.
const COUNTRY_NAME_LANGUAGES = ["en", "es", "ca", "fr", "nl", "de"];

// The countries by every name a visitor may type: the catalogue's, and each one's name in the languages above
// ("Germany", "Alemania", "Deutschland").
export function countryNames(
  catalogue: Pick<Countries, "countries">,
): CountryNames[] {
  const names = COUNTRY_NAME_LANGUAGES.map(
    (language) => new Intl.DisplayNames([language], { type: "region" }),
  );
  return catalogue.countries.map((country) => ({
    iso: country.iso,
    names: [
      country.name,
      ...country.aliases,
      ...names.map((name) => name.of(country.iso.toUpperCase())),
    ].filter((name): name is string => Boolean(name)),
  }));
}

// The matcher's library, asked for once: only a search with words needs it, so the page does not load it when it
// opens (spec §5).
let library: Promise<typeof AhoCorasick> | null = null;
export const loadMatcher = () =>
  (library ??= import("modern-ahocorasick").then((module) => module.default));

// A town's name has three letters at least ("ST" in a title is STMicroelectronics); a country's two ("UK").
export async function compileGazetteer(
  {
    places = [],
    ambiguous = [],
  }: Partial<Pick<Places, "places" | "ambiguous">>,
  countries: readonly CountryNames[] = [],
): Promise<Gazetteer> {
  const Matcher = await loadMatcher();
  const entries = new Map<string, Entry[]>();
  const own = new Map<string, Set<Entry>>();
  const towns: Town[] = [];
  const add = (name: string, entry: Entry, main = false) => {
    for (const key of nameKeys(name)) {
      if (key.length < (entry.kind === "town" ? 3 : 2)) continue;
      let named = entries.get(key);
      if (!named) entries.set(key, (named = []));
      if (!named.includes(entry)) named.push(entry);
      if (main) {
        let mains = own.get(key);
        if (!mains) own.set(key, (mains = new Set()));
        mains.add(entry);
      }
    }
  };
  for (const [shown, other, , cc, lat, lon, n, more = []] of places) {
    const town: Town = { kind: "town", name: shown, cc, lat, lon, n: n || 0 };
    towns.push(town);
    for (const name of [shown, other]) if (name) add(name, town, true);
    for (const name of more) if (name) add(name, town);
  }
  for (const country of countries) {
    const entry: Country = { kind: "country", cc: country.iso };
    for (const name of country.names) add(name, entry);
  }
  return {
    entries,
    own,
    towns,
    ambiguous: new Set(ambiguous.map(nameKey)),
    matcher: new Matcher([...entries.keys()].map((key) => ` ${key} `)),
  };
}

// A name found in the query: its key, the parts it covers, and the words (a to b) they belong to.
type Found = { key: string; from: number; to: number; a: number; b: number };

// Two towns of one name are both kept ("Bergen": Norway's and Germany's), unless the query names the country
// ("Bergen, Norway").
export function readQuery(
  text: unknown,
  gazetteer?: Gazetteer | null,
): Reading {
  // The words as the plain search splits them, with each comma kept as a word of its own: no name runs across a comma.
  const tokens = String(text || "")
    .replace(/,/g, " , ")
    .split(/[\s;]+/)
    .filter(Boolean);
  if (!gazetteer || !tokens.length)
    return {
      words: tokens.flatMap(wordsOf),
      placeWords: [],
      towns: [],
      countries: [],
      said: [],
    };
  // Each word in the form names are kept in, in parts ("Saint-Étienne": saint, etienne), and where its parts are.
  const parts: string[] = [];
  const owner: number[] = [];
  const first: number[] = [];
  const last: number[] = [];
  tokens.forEach((token, i) => {
    first[i] = parts.length;
    for (const part of token === ","
      ? [","]
      : nameKey(token).split(" ").filter(Boolean)) {
      parts.push(part);
      owner.push(i);
    }
    last[i] = parts.length - 1;
  });
  const partAt = new Map<number, number>();
  for (
    let i = 0, position = 1;
    i < parts.length;
    position += (parts[i] ?? "").length + 1, i++
  )
    partAt.set(position, i);
  const at = <Item>(list: readonly Item[], i: number): Item => list[i] as Item;

  // Every name that covers whole words, the longest first; a name inside a longer one found ("Frankfurt" in
  // "Frankfurt am Main") does not count.
  const found: Found[] = [];
  const hits = gazetteer.matcher
    .search(` ${parts.join(" ")} `)
    .map((hit) => {
      const key = hit.pattern.trim();
      const from = partAt.get(hit.start + 1) as number;
      return { key, from, to: from + key.split(" ").length - 1 };
    })
    .filter(
      (hit) =>
        at(first, at(owner, hit.from)) === hit.from &&
        at(last, at(owner, hit.to)) === hit.to,
    )
    .sort((x, y) => y.key.length - x.key.length || x.from - y.from);
  for (const hit of hits)
    if (!found.some((f) => hit.from <= f.to && f.from <= hit.to))
      found.push({ ...hit, a: at(owner, hit.from), b: at(owner, hit.to) });
  found.sort((x, y) => x.from - y.from);

  const countryOf = (f: Found) =>
    gazetteer.entries
      .get(f.key)
      ?.find((entry): entry is Country => entry.kind === "country");
  // The name right after another, with or without a comma between.
  const nextTo = (f: Found) =>
    found.find(
      (g) => g.a === f.b + 1 || (tokens[f.b + 1] === "," && g.a === f.b + 2),
    );
  const towns: Entry[] = [];
  const countries = new Set<string>();
  const used: Found[] = [];
  const qualifiers = new Set<Found>();
  const said = new Set<string>();
  for (const f of found) {
    if (countryOf(f)) continue;
    const next = nextTo(f);
    const country = next && countryOf(next);
    if (
      gazetteer.ambiguous.has(f.key) &&
      !CUES.has(nameKey(tokens[f.a - 1])) &&
      !country
    )
      continue;
    let named = gazetteer.entries.get(f.key) ?? [];
    // A name that is some town's own leaves out the towns that bear it only in another language: "Valencia" is
    // Valencia, not Valence, which Spanish calls Valencia too.
    const owners = gazetteer.own.get(f.key);
    if (owners?.size)
      named = named.filter(
        (entry) => entry.kind !== "town" || owners.has(entry),
      );
    // "Newport, UK": only the towns of that name in the country named after it.
    if (next && country && named.some((entry) => entry.cc === country.cc)) {
      named = named.filter((entry) => entry.cc === country.cc);
      qualifiers.add(next);
    }
    for (const entry of named) if (!towns.includes(entry)) towns.push(entry);
    used.push(f);
    said.add(f.key);
  }
  for (const f of found) {
    const country = countryOf(f);
    if (!country) continue;
    used.push(f);
    if (qualifiers.has(f)) continue;
    countries.add(country.cc);
    said.add(f.key);
  }

  // The words that go with the places: their own, the cue and link words just before them, and "y alrededores" just
  // after.
  const drop = new Set<number>();
  const isLink = (i: number) =>
    tokens[i] === "," || LINKS.has(nameKey(tokens[i]));
  for (const f of used) {
    for (let i = f.a; i <= f.b; i++) drop.add(i);
    for (
      let i = f.a - 1;
      i >= 0 && (isLink(i) || CUES.has(nameKey(tokens[i])));
      i--
    )
      drop.add(i);
    let j = f.b + 1;
    while (j < tokens.length && isLink(j)) j++;
    if (AROUND.has(nameKey(tokens[j])))
      for (let i = f.b + 1; i <= j; i++) drop.add(i);
  }
  const words: string[] = [];
  const placeWords: string[] = [];
  tokens.forEach((token, i) =>
    (drop.has(i) ? placeWords : words).push(...wordsOf(token)),
  );
  return {
    words,
    placeWords,
    towns: (towns as Town[]).map(({ name, cc, lat, lon }) => ({
      name,
      cc,
      lat,
      lon,
    })),
    countries: [...countries],
    said: [...said],
  };
}

// The countries a reading reaches: the ones it names, and those of every town with offers within km of a town it
// names (Vigo at 50 km reaches Portugal). They are the parts of the pile to fetch.
export function scopeCountries(
  reading: Reading,
  gazetteer: Gazetteer,
  km: number,
): string[] {
  const out = new Set(reading.countries);
  for (const town of reading.towns)
    for (const other of gazetteer.towns)
      if (
        !out.has(other.cc) &&
        distanceKm([town.lat, town.lon], [other.lat, other.lon]) <= km
      )
        out.add(other.cc);
  return [...out];
}
