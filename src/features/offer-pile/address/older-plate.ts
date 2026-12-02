import type { CatalogueIds } from "@/shared/plate/catalogue-ids";
import { encodePlate } from "@/shared/plate/codec";
import { isEmptyProfile, type Profile } from "@/shared/plate/profile";
import { hashOf, RADIUS, type SearchAddress } from "./search-address";

// A plate with a town (from before the search bar read places, FR-3): the town goes into the words and its distance
// into `r`, where the search reads places now, and the plate is written again without it, as the legacy did. Answers
// the new hash, or null when the plate has no town.
export function hashWithoutOlderTown(
  address: SearchAddress,
  profile: Profile,
  ids: CatalogueIds,
): string | null {
  if (!profile.place) return null;
  const moved: Profile = { ...profile, place: null };
  const km = profile.place.km || RADIUS;
  return hashOf({
    p: isEmptyProfile(moved) ? "" : encodePlate(moved, ids),
    q: [address.q, profile.place.name].filter(Boolean).join(" "),
    r: km !== RADIUS ? String(km) : "",
    a: address.areas.join(","),
    dbg: address.dbg ? "1" : "",
  });
}
