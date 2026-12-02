// Why a plate is refused. A code, not a sentence: the code row (005-filters)
// says it in the visitor's language.
// - wrong: it does not check out (a character changed, missing or added; junk; too long)
// - too-short: it ends before its content does
// - earlier-version: a version-1 plate, whose families no longer exist
// - newer-version: made by a newer version of the site
export type PlateRefusal =
  "wrong" | "too-short" | "earlier-version" | "newer-version";

export class PlateError extends Error {
  readonly reason: PlateRefusal;

  constructor(reason: PlateRefusal) {
    super(`plate refused: ${reason}`);
    this.name = "PlateError";
    this.reason = reason;
  }
}
