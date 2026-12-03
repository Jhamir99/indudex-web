import type { LoadedPile } from "@/features/offer-pile";
import { labelOf } from "@/shared/labels";

// The occupations section's lists (spec FR-7; the legacy's FilterPanel): each group's families with offers in the
// countries ticked (all countries when none is), the fullest first by the index's counts, and any family the plate
// names even at zero; a family's specialties (the catalogue's occupations of that family with offers) the same way.
// The counts order the lists and decide what is listed; they are not shown.

export type Row = { id: string; name: string; count: number };
export type GroupRows = { id: string; name: string; families: Row[] };

const fullestFirst = (a: Row, b: Row) =>
  b.count - a.count || a.name.localeCompare(b.name);

export function familyGroups(
  pile: Pick<LoadedPile, "index" | "catalogues">,
  countries: readonly string[],
  named: readonly string[],
  locale: string,
): GroupRows[] {
  const { families, groups } = pile.catalogues.families;
  const countOf = (id: string) => {
    const byCountry = pile.index.families[id]?.countries ?? {};
    const wanted = countries.length ? countries : Object.keys(byCountry);
    return wanted.reduce((sum, cc) => sum + (byCountry[cc]?.n ?? 0), 0);
  };
  return groups
    .map((group) => ({
      id: group.id,
      name: labelOf(group, locale),
      families: families
        .filter((family) => family.group === group.id)
        .map((family) => ({
          id: family.id,
          name: labelOf(family, locale),
          count: countOf(family.id),
        }))
        .filter((row) => row.count > 0 || named.includes(row.id))
        .sort(fullestFirst),
    }))
    .filter((group) => group.families.length > 0);
}

export function specialtiesOf(
  pile: Pick<LoadedPile, "index" | "catalogues">,
  family: string,
  named: readonly string[],
  locale: string,
): Row[] {
  const counts = pile.index.families[family]?.occupations ?? {};
  return pile.catalogues.occupations.occupations
    .filter((occupation) => occupation.code.startsWith(`${family}.`))
    .map((occupation) => ({
      id: occupation.code,
      name: labelOf(occupation, locale),
      count: counts[occupation.code] ?? 0,
    }))
    .filter((row) => row.count > 0 || named.includes(row.id))
    .sort(fullestFirst);
}
