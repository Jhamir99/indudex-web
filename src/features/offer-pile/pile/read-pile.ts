import type { CatalogueIds } from "@/shared/plate/catalogue-ids";
import {
  CATALOGUE_NAMES,
  type Catalogues,
  type PileIndex,
  PileRequestError,
  pileFiles,
} from "./pile-files";

// The current pile (FR-1): its version, its index and the seven catalogues of that version, and from them the ids the
// plate names entries of by position.

export type LoadedPile = {
  version: string;
  index: PileIndex;
  catalogues: Catalogues;
  ids: CatalogueIds;
};

// Each catalogue's ids in its order: the order is what a plate stores.
export function catalogueIdsOf(catalogues: Catalogues): CatalogueIds {
  return {
    families: catalogues.families.families.map((family) => family.id),
    countries: catalogues.countries.countries.map((country) => country.iso),
    languages: catalogues.languages.languages.map((language) => language.code),
    degrees: catalogues.degrees.degrees.map((degree) => degree.id),
    vetoes: catalogues.vetoes.vetoes.map((veto) => veto.id),
    occupations: catalogues.occupations.occupations.map(
      (occupation) => occupation.code,
    ),
  };
}

// Nothing published yet: indudex-api answers /pile with 404 `not-published`.
export const isNotPublished = (error: unknown) =>
  error instanceof PileRequestError && error.code === "not-published";

// Reads the pile; a failure is thrown as a PileRequestError (isNotPublished tells the first-day case apart).
export async function readPile(files = pileFiles): Promise<LoadedPile> {
  const { version, index } = await files.current();
  const loaded = await Promise.all(
    CATALOGUE_NAMES.map((name) => files.catalogue(version, name)),
  );
  const catalogues = Object.fromEntries(
    CATALOGUE_NAMES.map((name, i) => [name, loaded[i]]),
  ) as Catalogues;
  return { version, index, catalogues, ids: catalogueIdsOf(catalogues) };
}
