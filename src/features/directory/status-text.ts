import type { Translate } from "@/features/results";
import { isCountry, type Query, type Row, type View } from "./rows/list";

// The Index's status line (spec FR-3, FR-4; the legacy's): how many countries or employers are listed, in the places
// chosen, how many have offers today, or that nothing matches what was typed.
export function statusText({
  view,
  list,
  query,
  typed,
  chosen,
  placeNames,
  t,
  number,
  together,
}: {
  view: View;
  list: readonly Row[];
  query: Query;
  typed: string;
  chosen: readonly string[];
  // The places chosen in words ("Spain, Cataluña").
  placeNames: string;
  t: Translate;
  number: (n: number) => string;
  together: (names: readonly string[]) => string;
}): string {
  const q = typed.trim();
  const n = list.length;
  if (view === "countries") {
    if (!n && query.named.length)
      return t("noOffersIn", { country: together(query.named) });
    if (!n) return t("noCountryMatches", { q });
    return t("countries", { count: n, n: number(n) });
  }
  if (!n && query.words.length)
    return chosen.length
      ? t("noEmployerIn", { q, country: placeNames })
      : t("noEmployerMatches", { q });
  const withOffers = list.filter((row) => !isCountry(row) && row.count).length;
  const said = {
    count: n,
    n: number(n),
    m: number(withOffers),
    country: placeNames,
  };
  const every = withOffers === n;
  if (chosen.length) return t(every ? "employersIn" : "employersInToday", said);
  return t(every ? "employers" : "employersToday", said);
}
