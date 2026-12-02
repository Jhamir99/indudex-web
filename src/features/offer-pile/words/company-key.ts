import { foldLetters } from "./name-key";

// One employer under one key (the legacy's app/lib/company-key.ts): "Siemens AG", "SIEMENS" and "Siemens" are
// "siemens" (accents, capitals, a legal form at the end and "and" tell no employers apart). The lists are the
// legacy's, copied by a script.

const LEGAL = new Set([
  "and",
  "und",
  "gmbh",
  "ag",
  "se",
  "kg",
  "kgaa",
  "ohg",
  "ug",
  "mbh",
  "co",
  "inc",
  "incorporated",
  "ltd",
  "limited",
  "llc",
  "llp",
  "plc",
  "corp",
  "corporation",
  "sa",
  "sas",
  "sasu",
  "sarl",
  "sl",
  "slu",
  "spa",
  "srl",
  "bv",
  "nv",
  "ab",
  "as",
  "asa",
  "oy",
  "oyj",
  "aps",
  "group",
  "gruppe",
  "groupe",
  "grupo",
  "holding",
  "holdings",
  "sau",
  "slp",
  "sll",
  "sccl",
  "scoop",
  "cb",
  "sro",
  "spzoo",
  "kft",
  "zrt",
  "nyrt",
  "bt",
  "doo",
  "dd",
  "ek",
  "lda",
  "snc",
  "sci",
  "eurl",
  "vof",
  "αε",
  "επε",
  "ικε",
  "οε",
  "еоод",
  "оод",
  "ад",
]);
// The forms written before the name, in Russian and Ukrainian (ООО «Мегафон»).
const LEADING = new Set([
  "ооо",
  "оао",
  "ао",
  "пао",
  "зао",
  "тов",
  "пат",
  "прат",
]);

// A name's words, legal forms and all: "Schmidt & Co. GmbH" → schmidt, and, co, gmbh. Letters fold as a town's do,
// initials join in any alphabet (S.A.U., Α.Ε.), and no letter is lost.
export function nameWords(name: unknown): string[] {
  return foldLetters(name)
    .replace(/&/g, " and ")
    .replace(/\bs\.\s?coop\b\.?/g, "scoop")
    .replace(/\bsp\.?\s?z\s?o\.?\s?o\b\.?/g, "spzoo")
    .replace(/\bspol\.?\s+s\s+r\.?\s?o\b\.?/g, "sro")
    .replace(/(?<![\p{L}\p{N}])(\p{L})\.(?=\p{L}\.)/gu, "$1")
    .replace(/(?<![\p{L}\p{N}])(\p{L})\/(\p{L})(?![\p{L}\p{N}])/gu, "$1$2")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

// The legal forms and joiners come off the end only («Müller GmbH & Co. KG» is müller), and the Russian ones off the
// front: elsewhere they are the name's own words («SAS Institute», «Groupe SEB»).
export function companyKey(name: unknown): string {
  const words = nameWords(name);
  let start = 0;
  let end = words.length;
  while (end > 1 && LEGAL.has(words[end - 1] ?? "")) end--;
  while (end - start > 1 && LEADING.has(words[start] ?? "")) start++;
  return words.slice(start, end).join(" ");
}
