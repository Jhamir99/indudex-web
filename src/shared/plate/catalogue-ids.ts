// The ids of each catalogue a plate names entries of by position, in
// catalogue order: a plate stores "the third family", not "2144". The
// catalogues only grow at their end (the processor guards it), so a plate made
// today keeps meaning the same. 004-offer-pile builds this from the catalogues
// the API serves; tests use test-fixtures/catalogue-ids.json.
export type CatalogueIds = {
  // ISCO-08 unit groups of the site's occupations.
  families: readonly string[];
  // ISO 3166 codes, lower case.
  countries: readonly string[];
  // ISO 639-1 codes.
  languages: readonly string[];
  degrees: readonly string[];
  // Deal-breakers a visitor can tick.
  vetoes: readonly string[];
  // ESCO occupations, whose code starts with their family's.
  occupations: readonly string[];
};
