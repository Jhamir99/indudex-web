import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Catalogues, LoadedPile } from "@/features/offer-pile";
import type { CatalogueIds } from "@/shared/plate/catalogue-ids";

// The real pile of 004's fixtures (src/features/offer-pile/test-fixtures/, its README says where it comes from), read
// from disk for the panel's tests: a test may not import another feature's files, only its index.

const folder = join(import.meta.dirname, "../offer-pile/test-fixtures");
const read = <Data>(path: string): Data =>
  JSON.parse(readFileSync(join(folder, path), "utf8")) as Data;
const NAMES = [
  "families",
  "occupations",
  "countries",
  "languages",
  "degrees",
  "seniority",
  "vetoes",
] as const;

export function testPile(): LoadedPile {
  const catalogues = Object.fromEntries(
    NAMES.map((name) => [name, read(`catalogues/${name}.json`)]),
  ) as Catalogues;
  const ids: CatalogueIds = {
    families: catalogues.families.families.map((family) => family.id),
    countries: catalogues.countries.countries.map((country) => country.iso),
    languages: catalogues.languages.languages.map((language) => language.code),
    degrees: catalogues.degrees.degrees.map((degree) => degree.id),
    vetoes: catalogues.vetoes.vetoes.map((veto) => veto.id),
    occupations: catalogues.occupations.occupations.map(
      (occupation) => occupation.code,
    ),
  };
  return {
    version: "20261202T210919Z",
    index: read("index.json"),
    catalogues,
    ids,
    regions: read("regions.json"),
  };
}

// The panel's words as a test sees them: the key and its values.
export const echo = (key: string, values?: Record<string, string | number>) =>
  values
    ? `${key}(${Object.entries(values)
        .map(([k, v]) => `${k}=${v}`)
        .join(",")})`
    : key;
