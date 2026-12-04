import { countryOfArea } from "@/shared/places/areas";
import type { Offer } from "../pile/pile-files";

// Regions and provinces by their NUTS codes (the legacy's app/lib/areas.ts): an offer carries its town's NUTS 3 code
// (`n`), and a region or a province is a code its own begins with ("Barcelona" ES511 is in "Cataluña" ES51).

// The country of an area's code: shared with the panel and the Index (src/shared/places/areas.ts).
export { countryOfArea };

// An offer in the regions or provinces chosen for its country; one of a country with none chosen passes, and one with
// no code when its country has some chosen does not.
export function inAreas(
  offer: Pick<Offer, "cc" | "n">,
  codes: readonly string[],
): boolean {
  if (!codes.length) return true;
  const mine = codes.filter((code) => countryOfArea(code) === offer.cc);
  return (
    !mine.length || mine.some((code) => String(offer.n ?? "").startsWith(code))
  );
}
