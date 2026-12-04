import type { Catalogues } from "@/features/offer-pile";
import type { components } from "@/lib/api/schema";
import { fold } from "./fold";
import { type Hit, type TitleNode, titleRules } from "./title-rules";

// What a CV suggests for the profile, read on the device from its text alone (spec FR-5 to FR-7): the degree families
// it names, the languages it lists at a working level, the occupation families its job titles belong to. Nothing
// identifying is looked for, and nothing leaves this function but those suggestions. The legacy's app/lib/cv.ts
// (JustJans/indudex@847ee526), its rules and limits as they were.

export type FamilyTitles = components["schemas"]["FamilyTitles"];

// The degrees catalogue's degree in any engineering: dropped when a precise one is found (the legacy's codec).
export const ANY_ENGINEERING = "engineering-any";
// The families ticked at most, the most named first (spec FR-5).
export const MOST_FAMILIES = 4;

const T = titleRules(fold);
// A level worth calling "a language you work in", and the levels that are not.
const LEVEL =
  /\b(?:native|fluent|bilingual|c1|c2|b1|b2|advanced|upper intermediate|intermediate|working knowledge|professional|nativo|nativa|fluido|fluida|avanzado|avanzada|intermedio|intermedia|bilingue|nivel|niveau|courant|maternelle|muttersprache|fliessend|verhandlungssicher|moedertaal|vloeiend|goed|flytande|modersmal|flytende|morsmal)\b/;
const LOW =
  /\b(?:a1|a2|basic|basico|basica|beginner|elementary|notions|nociones|grundkenntnisse|debutant|basis|nyborjare|nybegynner)\b/;
const SECTION =
  /\b(?:languages?|idiomas?|langues?|sprachen|talen|sprak|lingue|linguas?)\b/;
// The lines under a "Languages" heading still read as its list.
const HEADING_REACH = 8;
// "Spanish (native), English (C1), Dutch (A2)" is three statements on one line.
const segments = (line: string): string[] =>
  line
    .split(/[,;/•|.]+/)
    .map((segment) => segment.trim())
    .filter(Boolean);

// The job titles in one trie, built once per catalogue: 71 regexes over 80,581 titles, compiled at each reading, held
// the legacy's page five to nine seconds.
const indexes = new WeakMap<
  FamilyTitles,
  { trie: TitleNode; preferred: Map<string, Set<string>> }
>();
function termIndex(titles: FamilyTitles) {
  let index = indexes.get(titles);
  if (!index) {
    const entries = Object.entries(titles.families);
    index = {
      trie: T.index(
        Object.fromEntries(
          entries.map(([id, family]) => [
            id,
            Object.values(family.labels).flat(),
          ]),
        ),
      ),
      preferred: new Map(
        entries.map(([id, family]) => [
          id,
          new Set(family.preferred.map(T.clean)),
        ]),
      ),
    };
    indexes.set(titles, index);
  }
  return index;
}

export interface CvSuggestions {
  degrees: string[];
  languages: string[];
  families: string[];
  // The titles that named the families (tests only: the reader ticks no words).
  roles: string[];
}

export function readCv(
  text: string,
  catalogues: Pick<Catalogues, "degrees" | "languages"> & {
    titles: FamilyTitles | null;
  },
): CvSuggestions {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const folded = lines.map(T.clean);

  // Degrees: a line with a degree word and a family stem.
  const degreeWord = new RegExp(
    `(?:^|[^a-z0-9])(?:${catalogues.degrees.words})(?![a-z0-9])`,
  );
  const degrees: string[] = [];
  for (const degree of catalogues.degrees.degrees) {
    const stem = new RegExp(`(?:^|[^a-z0-9])(?:${degree.stems})`);
    if (folded.some((line) => degreeWord.test(line) && stem.test(line)))
      degrees.push(degree.id);
  }
  if (degrees.length > 1 && degrees.includes(ANY_ENGINEERING))
    degrees.splice(degrees.indexOf(ANY_ENGINEERING), 1);

  // Languages: a language name next to a level that is not a beginner's, or within a few lines of a "Languages"
  // heading; each statement on a line is read on its own.
  const languages: string[] = [];
  const headingAt = folded.findIndex(
    (line) => line.length <= 30 && SECTION.test(line),
  );
  for (const language of catalogues.languages.languages) {
    const name = new RegExp(
      `(?:^|[^a-z0-9])(?:${language.names.map(T.phrase).join("|")})(?![a-z0-9])`,
    );
    const hit = folded.some((line, i) =>
      segments(line).some(
        (segment) =>
          name.test(segment) &&
          !LOW.test(segment) &&
          (LEVEL.test(segment) ||
            (headingAt >= 0 &&
              i > headingAt &&
              i <= headingAt + HEADING_REACH)),
      ),
    );
    if (hit) languages.push(language.code);
  }

  // Occupations: every title found, line by line, the most often named family first.
  if (!catalogues.titles)
    return { degrees, languages, families: [], roles: [] };
  const { trie, preferred } = termIndex(catalogues.titles);
  const counts = new Map<string, number>();
  const found = new Map<string, string[]>();
  for (const line of folded) {
    const hits: Hit[] = [];
    for (const [id, texts] of T.find(trie, line))
      for (const text of texts)
        hits.push({ id, text, named: Boolean(preferred.get(id)?.has(text)) });
    for (const hit of T.winners(hits)) {
      counts.set(hit.id, (counts.get(hit.id) ?? 0) + 1);
      const titles = found.get(hit.id) ?? [];
      if (!titles.includes(hit.text)) found.set(hit.id, [...titles, hit.text]);
    }
  }
  const families = [...counts].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const roles = [
    ...new Set(families.flatMap((id) => found.get(id) ?? [])),
  ].slice(0, 4);
  return {
    degrees,
    languages,
    families: families.slice(0, MOST_FAMILIES),
    roles,
  };
}
