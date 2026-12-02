import type { Offer } from "../pile/pile-files";

// The list's order (FR-11; the legacy's sortOffers in app/lib/gates.ts, newestFirst and splitVia in app/lib/search.ts).

const DAY_MS = 24 * 60 * 60 * 1000;
// The day `days` before `now`, as an offer's day is written ("2026-11-14").
export const dayBefore = (days: number, now = Date.now()) =>
  new Date(now - days * DAY_MS).toISOString().slice(0, 10);

type Dated = Pick<Offer, "id"> & Partial<Pick<Offer, "d" | "cc">>;
const byDayThenId = (a: Dated, b: Dated) =>
  String(b.d ?? "").localeCompare(String(a.d ?? "")) ||
  String(a.id).localeCompare(String(b.id));

// Newest first, offers of the same day by id: the same list whichever file arrived first; undated last.
export function newestFirst<O extends Dated>(offers: readonly O[]): O[] {
  return [...offers].sort(byDayThenId);
}

// The visitor's countries in the order chosen, then the others, remote work and then unknown countries last; newest
// first inside each group. An offer posted more than six months ago comes after all the others, in the same order
// among its like: a post kept open for good, or one nobody is filling.
export const OLD_DAYS = 182;
export function sortOffers<O extends Dated>(
  offers: readonly O[],
  search: { countries: readonly string[] },
  now = Date.now(),
): O[] {
  const rank = new Map(search.countries.map((cc, i) => [cc, i]));
  const old = dayBefore(OLD_DAYS, now);
  const groupOf = (offer: O) => {
    const cc = offer.cc ?? "";
    const country =
      cc === "xx" ? 900 : !cc || cc === "zz" ? 950 : (rank.get(cc) ?? 800);
    return (offer.d && offer.d < old ? 1000 : 0) + country;
  };
  return [...offers].sort(
    (a, b) => groupOf(a) - groupOf(b) || byDayThenId(a, b),
  );
}

// The employers' own offers first, then the intermediaries' (a source the index marks `via`) in a section of their
// own: an aggregator's copy never mixes with the source.
export function splitVia<O extends Pick<Offer, "s">>(
  offers: readonly O[],
  isVia: (source: string) => boolean,
): { origin: O[]; via: O[] } {
  const origin: O[] = [];
  const via: O[] = [];
  for (const offer of offers) (isVia(offer.s) ? via : origin).push(offer);
  return { origin, via };
}
