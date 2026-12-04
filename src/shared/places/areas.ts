// Places by their codes (the legacy's app/lib/areas.ts): a NUTS code ("ES511": Barcelona, in "ES51": Cataluña) or a
// country's two small letters. The search (004), the panel (005) and the Index (010) read them alike.

// The country of an area's code (NUTS writes Greece EL and the United Kingdom UK).
const NUTS_COUNTRY: Record<string, string> = { EL: "gr", UK: "gb" };
export const countryOfArea = (code: string): string =>
  NUTS_COUNTRY[code.slice(0, 2)] ?? code.slice(0, 2).toLowerCase();

// An area's code as the address writes it: two letters and up to four more.
export const isAreaCode = (code: string): boolean =>
  /^[A-Z]{2}[A-Z0-9]{1,4}$/.test(code);

// A place an employer has offers in: a NUTS code, or its country's two letters for offers placed no closer.
export const isAreaPlace = (at: string): boolean => at.length > 2;
export const countryOfPlace = (at: string): string =>
  /^[a-z]{2}$/.test(at) ? at : countryOfArea(at);

// A place among the countries and areas chosen: in a chosen country, and in one of its chosen areas when it has some.
export function inChosen(
  at: string,
  countries: readonly string[],
  codes: readonly string[],
): boolean {
  const cc = countryOfPlace(at);
  if (!countries.includes(cc)) return false;
  const mine = codes.filter((code) => countryOfArea(code) === cc);
  return (
    !mine.length || (at.length > 2 && mine.some((code) => at.startsWith(code)))
  );
}
