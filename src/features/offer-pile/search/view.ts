import { splitVia } from "../judge/order";
import { type NarrowStage, narrow } from "../narrow/narrow";
import type { Offer } from "../pile/pile-files";
import type { SearchResult } from "./run-search";

// What a screen shows of a search's result (FR-11, FR-15): narrowed by the regions, the posting window and the words,
// without a request, the intermediaries' offers apart.
export type OfferView = {
  offers: Offer[];
  via: Offer[];
  left: Record<NarrowStage, number>;
};

export function viewOf(
  result: SearchResult,
  countryName: (cc: string) => string,
  now = Date.now(),
): OfferView {
  const viaSources = new Set(result.viaSources);
  const narrowed = narrow(result.offers, {
    areas: result.areas,
    posted: result.search.posted,
    words: result.reading.words,
    countryName,
    now,
  });
  const { origin, via } = splitVia(narrowed.offers, (source) =>
    viaSources.has(source),
  );
  return { offers: origin, via, left: narrowed.left };
}
