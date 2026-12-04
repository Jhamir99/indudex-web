// The results' public entry: the area under the search page's status line, and the card the first page (008) reuses.
export { Results } from "./results";
export { OfferCard } from "./card/offer-card";
// When the offers were updated: under the results, and at the foot of the first page (008).
export { UpdateLine } from "./update-line";
// The privacy page (009) forgets the marks.
export { forgetMarks, SEEN_DAYS } from "./marks/marks";
// The Index's company panel (010) writes a pay as the cards do.
export { payText, type Translate } from "./words/card-words";
// The offer's page (011) names it in its title as the card does.
export { titleOf } from "./words/card-words";
// The Index's list (010) presses its Show more as the results' does.
export { useAutoPress } from "./list/use-show-more";
