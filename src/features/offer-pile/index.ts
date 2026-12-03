// The offer pile's public entry (AGENTS.md, Features): the hook a screen reads the search from, and its state's types.
export { useOfferPile } from "./search/use-offer-pile";
export type { Dropped, SearchResult, SearchState } from "./search/run-search";
export type { OfferView } from "./search/view";
export type { Stage, Stop, Verdict } from "./judge/judge";
export type { NarrowStage } from "./narrow/narrow";
export type { Offer } from "./pile/pile-files";
export type { LoadedPile } from "./pile/read-pile";
export type { Catalogues, Regions } from "./pile/pile-files";
// The address after `#`: what the search reads, and how the screens write it (005).
export {
  DISTANCES,
  hashOf,
  pushHash,
  RADIUS,
  readSearchAddress,
  replaceHash,
  type SearchAddress,
} from "./address/search-address";
export { distanceKm } from "./judge/distance";
