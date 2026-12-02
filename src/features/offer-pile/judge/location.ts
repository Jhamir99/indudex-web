import { nameKey, namesAny } from "../words/name-key";
import type { Offer } from "../pile/pile-files";
import { distanceKm } from "./distance";

// Where an offer must be (FR-8; the legacy's makeLocation in app/lib/gates.ts).

// A town the search bar read, with its position.
export type TypedTown = { name: string; cc: string; lat: number; lon: number };

// Where the search looks: the countries chosen or typed, whether remote work is fine, the towns typed and the
// distance around them, and the places' names as the bar read them (FR-13).
export type Whereabouts = {
  countries: readonly string[];
  remote: boolean;
  places: readonly TypedTown[];
  km: number;
  said?: readonly string[];
};

export type LocationStop =
  | { stage: "COUNTRY"; reason: "only-remote-chosen" }
  | { stage: "COUNTRY"; reason: "remote-not-allowed" }
  | { stage: "COUNTRY"; reason: "country-not-chosen"; cc: string }
  | { stage: "PLACE"; reason: "too-far"; km: number; places: string[] }
  | { stage: "PLACE"; reason: "not-on-map" };

// An offer's country is unknown when the pile says `zz`, or nothing (the legacy wrote "").
const unknownCountry = (cc: string) => !cc || cc === "zz";

// Where an offer must be: in a country chosen, or within km of a town typed. A town narrows its own country to the
// land around it: Spain and Vigo is the land around Vigo; France and Vigo, all of France and the land around Vigo;
// Vigo alone, the land around Vigo, over the border too. An offer whose title, employer or place names a place typed
// is there as well (one offer for several towns is filed under one; "Zurich Insurance" typed must find the company).
// Once anything is chosen, remote work comes only when allowed.
export function makeLocation(
  where: Whereabouts,
): (offer: Offer) => LocationStop | null {
  const countries = new Set(where.countries);
  const places = where.places;
  const said = where.said ?? places.map((place) => nameKey(place.name));
  const narrowed = new Set(places.map((place) => place.cc));
  // A job run in many towns (`m`, one offer per country) is near any of them.
  const spots = (offer: Offer): [number, number][] =>
    [
      offer.g,
      ...(offer.m ?? []).flatMap((place): [number, number][] =>
        place.length === 3 ? [[place[1], place[2]]] : [],
      ),
    ].filter((spot): spot is [number, number] => Boolean(spot));
  const near = (offer: Offer) =>
    spots(offer).some((spot) =>
      places.some(
        (place) => distanceKm(spot, [place.lat, place.lon]) <= where.km,
      ),
    );
  const names = (offer: Offer) =>
    said.length > 0 &&
    namesAny(
      [
        offer.t,
        offer.te,
        offer.c,
        offer.ci,
        offer.l,
        ...(offer.m ?? []).map((place) => place[0]),
      ]
        .filter(Boolean)
        .join(" · "),
      said,
    );
  return (offer) => {
    if (near(offer) || names(offer)) return null;
    // No country and no place: everywhere, unless remote work was chosen alone, which asks for remote offers only.
    if (!countries.size && !places.length)
      return !where.remote || offer.cc === "xx"
        ? null
        : { stage: "COUNTRY", reason: "only-remote-chosen" };
    if (offer.cc === "xx")
      return where.remote
        ? null
        : { stage: "COUNTRY", reason: "remote-not-allowed" };
    if (unknownCountry(offer.cc)) return null;
    if (narrowed.has(offer.cc))
      return spots(offer).length
        ? {
            stage: "PLACE",
            reason: "too-far",
            km: where.km,
            places: places.map((place) => place.name),
          }
        : { stage: "PLACE", reason: "not-on-map" };
    if (!countries.has(offer.cc))
      return { stage: "COUNTRY", reason: "country-not-chosen", cc: offer.cc };
    return null;
  };
}
