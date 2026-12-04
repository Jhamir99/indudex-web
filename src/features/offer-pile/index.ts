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
// For the Index (010): the pile without starting a search, and the rules it shares with the search: how words and
// countries are read, how a company's name becomes its key, and the hash that files a key.
export { readPile } from "./pile/read-pile";
// For the offer's page (011): the files through the site's server's client, the offers by id, the plate's ids.
export {
  PileRequestError,
  pileFilesOf,
  type GoneOffer,
  type OfferLookup,
  type PileIndex,
} from "./pile/pile-files";
export { catalogueIdsOf } from "./pile/read-pile";
export {
  compileGazetteer,
  countryNames,
  readQuery,
  type CountryNames,
  type Gazetteer,
} from "./words/query";
export { companyKey } from "./words/company-key";
export { nameKey } from "./words/name-key";
export { bucketOf } from "./words/word-index";
