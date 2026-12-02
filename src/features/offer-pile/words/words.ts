import { fold } from "../argus/text";
import type { Offer } from "../pile/pile-files";
import { companyKey } from "./company-key";

// The plain search (the legacy's app/lib/search.ts and offer-text.ts): words typed, matched against an offer's titles,
// employer, towns, place and country, accent-blind with Argus's fold; and the one rule every list applies, an offer
// past its last day is not shown (FR-10, FR-12).

// Every field that holds a title: as written, then in each language the legacy showed.
export const TITLE_FIELDS = ["t", "te", "ts", "tc", "tf", "tn", "td"] as const;

type Searchable = Pick<Offer, "c"> &
  Partial<Pick<Offer, (typeof TITLE_FIELDS)[number] | "ci" | "m" | "l" | "cc">>;

// The text a search with words looks in, the same as the word index's: the titles, the employer, the towns and the
// place as the source wrote it.
export const offerText = (offer: Searchable): string[] =>
  [
    ...TITLE_FIELDS.map((field) => offer[field]),
    offer.c,
    offer.ci,
    ...(offer.m ?? []).map((place) => place[0]),
    offer.l,
  ].filter((text): text is string => Boolean(text));

// Letters counted, not UTF-16 units: an emoji alone was a "word" of two and broke the search. A pasted paragraph is
// read for its first MOST_WORDS words, each once.
const MOST_WORDS = 8;
export function wordsOf(typed: unknown): string[] {
  return [
    ...new Set(
      fold(typed)
        .split(/[\s,;]+/)
        .filter((word) => [...word].length >= 2 && /[\p{L}\p{N}]/u.test(word)),
    ),
  ].slice(0, MOST_WORDS);
}

// A word of three letters or fewer counts only whole: "CAD" is CAD, not Academic Work or cadena (a user test of the
// legacy's, 29 October 2026). A longer word is found inside others too, as German joins words ("Servicetechniker"
// holds "techniker").
const LETTER = /[\p{L}\p{N}]/u;
export const wholeOnly = (word: string): boolean => [...word].length <= 3;
export function holdsWord(text: string, word: string): boolean {
  if (!wholeOnly(word)) return text.includes(word);
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1))
    if (
      !LETTER.test(text[i - 1] ?? " ") &&
      !LETTER.test(text[i + word.length] ?? " ")
    )
      return true;
  return false;
}

// An employer's key as one word ("Siemens Energy AG" → "@siemens_energy"), so a company called Alan does not bring
// Palantir. Empty for a key under two letters.
export function companyToken(name: string): string {
  const key = companyKey(name);
  return key.length >= 2 ? `@${key.replace(/ /g, "_")}` : "";
}

// Every word must appear somewhere in the offer's text or its country's name, a short word whole; a company's key
// ("@alan") must be the offer's employer's. Each offer's text is folded once and kept: typing over a list only looks
// the words up.
const folded = new WeakMap<object, string>();
const tokens = new WeakMap<object, string>();

// An offer's text and its country's name, folded, once per offer: the search folds a result's offers while the
// browser is idle (foldWhenIdle), so the first key typed over a long list only looks the words up (offer pile T014).
export function foldedText(
  offer: Searchable,
  countryName: (cc: string) => string = () => "",
): string {
  let text = folded.get(offer);
  if (text === undefined) {
    text = fold(
      [...offerText(offer), countryName(offer.cc ?? "")]
        .filter(Boolean)
        .join(" "),
    );
    folded.set(offer, text);
  }
  return text;
}
export const isFolded = (offer: object): boolean => folded.has(offer);

export function matchesWords(
  offer: Searchable,
  words: readonly string[],
  countryName: (cc: string) => string = () => "",
): boolean {
  if (!words.length) return true;
  const text = foldedText(offer, countryName);
  const tokenOf = () => {
    let token = tokens.get(offer);
    if (token === undefined) tokens.set(offer, (token = companyToken(offer.c)));
    return token;
  };
  return words.every((word) =>
    word[0] === "@" ? tokenOf() === word : holdsWord(text, word),
  );
}

// An offer past its last day; the last day itself is still open. `today` as an offer's day is written ("2026-12-02").
export const isExpired = (
  offer: Pick<Offer, "x">,
  today = new Date().toISOString().slice(0, 10),
): boolean => Boolean(offer.x && offer.x < today);
