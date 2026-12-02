// A catalogue entry's name in the page's language (spec FR-17): the catalogue's own label for it (es, ca, …), the
// English `label` when it has none; languages and countries by the browser's own names, which the catalogues do not
// carry in every language.

type Labelled = { label: string } & Partial<Record<string, unknown>>;

export function labelOf(entry: Labelled, locale: string): string {
  const own = entry[locale];
  return typeof own === "string" && own ? own : entry.label;
}

const names = new Map<string, Intl.DisplayNames>();
function displayNames(
  locale: string,
  type: "language" | "region",
): Intl.DisplayNames {
  const key = `${locale}:${type}`;
  let found = names.get(key);
  if (!found)
    names.set(key, (found = new Intl.DisplayNames([locale], { type })));
  return found;
}

// A language by its ISO 639-1 code, as the page's language names it ("alemán", "alemany"), the code when unknown.
export const languageName = (code: string, locale: string): string =>
  displayNames(locale, "language").of(code) ?? code;

// A country by its ISO 3166 code (lower case in the pile), as the page's language names it.
export const countryName = (cc: string, locale: string): string =>
  displayNames(locale, "region").of(cc.toUpperCase()) ?? cc;
