"use client";

import { useCallback, useMemo, useState } from "react";
import type { LoadedPile } from "@/features/offer-pile";
import { encodePlate } from "@/shared/plate/codec";
import {
  familyOfSpecialty,
  isEmptyProfile,
  normaliseProfile,
  type Profile,
} from "@/shared/plate/profile";
import {
  areaListsOf,
  codesOf,
  type Lists,
  pickArea,
  tickAllAreas,
  tickAllProvinces,
  tickArea,
  type Ticks,
  ticksOf,
} from "@/shared/places/area-lists";

// What the panel holds while the visitor chooses (spec FR-15, FR-16; the legacy's useFilters): the profile it says,
// the regions and provinces ticked under each country, and whether it holds choices not searched yet. A choice shows
// at once (the ticks, a family's specialties, the marks, the Filters count, the code); the page searches it.

// The country of an area's code (NUTS writes Greece EL and the United Kingdom UK).
const NUTS_COUNTRY: Record<string, string> = { EL: "gr", UK: "gb" };
const countryOfArea = (code: string) =>
  NUTS_COUNTRY[code.slice(0, 2)] ?? code.slice(0, 2).toLowerCase();

type Next = Partial<Profile> | ((now: Profile) => Partial<Profile>);

export function useFilters(pile: LoadedPile | null, locale: string) {
  const [profile, setProfile] = useState<Profile>(() => normaliseProfile({}));
  const [areaTicks, setAreaTicks] = useState<Record<string, Ticks>>({});
  // The regions and provinces the search asked for (the address's `a`), for a country whose ticks were not touched.
  const [searchedAreas, setSearchedAreas] = useState<string[]>([]);
  // The two lists of words as typed, said back as they were written.
  const [rolesText, setRolesText] = useState("");
  const [noWordsText, setNoWordsText] = useState("");
  const [pending, setPending] = useState(false);

  const listsOf = useCallback(
    (cc: string): Lists =>
      pile
        ? areaListsOf(pile.regions, cc, locale)
        : { regions: [], provinces: [] },
    [pile, locale],
  );
  const ticksFor = useCallback(
    (cc: string): Ticks =>
      areaTicks[cc] ??
      ticksOf(
        searchedAreas.filter((code) => countryOfArea(code) === cc),
        listsOf(cc),
      ),
    [areaTicks, searchedAreas, listsOf],
  );
  // The codes the ticks under each country stand for, or the ones searched for a country not touched.
  const areas = useMemo(
    () =>
      profile.countries.flatMap((cc) => {
        const ticks = areaTicks[cc];
        return ticks
          ? codesOf(listsOf(cc), ticks)
          : searchedAreas.filter((code) => countryOfArea(code) === cc);
      }),
    [profile, areaTicks, searchedAreas, listsOf],
  );
  const code =
    pile && !isEmptyProfile(profile) ? encodePlate(profile, pile.ids) : "";

  // A choice: the profile the panel says now; a specialty left ticked under a family just unticked goes with it. The
  // panel has no town (the bar reads places), no highest degree and no ready-made deal-breakers of its own.
  const choose = useCallback((next: Next) => {
    setProfile((now) => {
      const merged = {
        ...now,
        ...(typeof next === "function" ? next(now) : next),
      };
      return normaliseProfile({
        ...merged,
        specialties: merged.specialties.filter((specialty) =>
          merged.families.includes(familyOfSpecialty(specialty)),
        ),
        place: null,
        highest: "none",
        vetoes: [],
      });
    });
    setPending(true);
  }, []);

  // The panel set from a search (the address), or emptied.
  const reset = useCallback(
    (next: Profile, searched: readonly string[] = []) => {
      setProfile(next);
      setAreaTicks({});
      setSearchedAreas(
        searched.filter((code) => next.countries.includes(countryOfArea(code))),
      );
      setRolesText(next.roles.join(", "));
      setNoWordsText(next.noWords.join(", "));
      setPending(false);
    },
    [],
  );

  const setTicks = (cc: string, ticks: Ticks) => {
    setAreaTicks((all) => ({ ...all, [cc]: ticks }));
    setPending(true);
  };

  return {
    profile,
    code,
    areas,
    rolesText,
    noWordsText,
    pending,
    listsOf,
    ticksFor,
    choose,
    reset,
    setRolesText,
    setNoWordsText,
    // The choices are being searched now.
    settle: () => setPending(false),
    clear: () => {
      reset(normaliseProfile({}));
      setPending(true);
    },
    // A country unticked forgets its regions: ticked again, it is the whole country again.
    tickCountry: (cc: string, checked: boolean) => {
      choose((now) => ({
        countries: checked
          ? [...now.countries.filter((c) => c !== cc), cc]
          : now.countries.filter((c) => c !== cc),
      }));
      if (!checked)
        setAreaTicks((all) =>
          Object.fromEntries(
            Object.entries(all).filter(([country]) => country !== cc),
          ),
        );
    },
    tickArea: (
      cc: string,
      kind: "region" | "province",
      areaCode: string,
      checked: boolean,
    ) =>
      setTicks(
        cc,
        tickArea(kind, areaCode, checked, listsOf(cc), ticksFor(cc)),
      ),
    tickAllAreas: (cc: string, on: boolean) =>
      setTicks(cc, tickAllAreas(listsOf(cc), on)),
    tickAllProvinces: (cc: string, region: string, on: boolean) =>
      setTicks(cc, tickAllProvinces(region, listsOf(cc), ticksFor(cc), on)),
    // A region or province found by the search box ticks its country with that area alone (or beside the others).
    pickArea: (areaCode: string) => {
      const cc = countryOfArea(areaCode);
      const ticked = profile.countries.includes(cc);
      setTicks(cc, pickArea(areaCode, listsOf(cc), ticksFor(cc), ticked));
      if (!ticked) choose((now) => ({ countries: [...now.countries, cc] }));
    },
  };
}

export type Filters = ReturnType<typeof useFilters>;
