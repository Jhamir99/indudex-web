import { hashOf } from "@/features/offer-pile";
import type { CatalogueIds } from "@/shared/plate/catalogue-ids";
import { encodePlate } from "@/shared/plate/codec";

// The search page's address for offers like one (spec FR-4): its occupations in its country, as a profile code; ""
// when the catalogues know neither (a remote offer of a family no longer listed).
export function similarHash(
  families: readonly string[],
  country: string,
  ids: CatalogueIds,
): string {
  const known = families.filter((family) => ids.families.includes(family));
  const countries = ids.countries.includes(country) ? [country] : [];
  if (!known.length && !countries.length) return "";
  return hashOf({ p: encodePlate({ families: known, countries }, ids) });
}
