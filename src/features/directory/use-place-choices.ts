"use client";

import { useCallback, useState } from "react";
import {
  type Areas,
  areaListsOf,
  codesOf,
  pickArea,
  tickAllAreas,
  tickArea,
  type Ticks,
  ticksOf,
} from "@/shared/places/area-lists";
import { countryOfArea } from "@/shared/places/areas";
import type { PlaceChoices } from "@/shared/places/place-picker";

// The Index's places (spec FR-5): the countries and areas the address names, ticked in the shared picker, each tick
// written back to the address. The ticks of each country are kept as ticked, so "All" stays ticked though the address
// then names the whole country, as 005's panel keeps them.

export function usePlaceChoices({
  areas,
  locale,
  countries,
  codes,
  onChange,
}: {
  areas: Areas;
  locale: string;
  countries: readonly string[];
  codes: readonly string[];
  onChange: (countries: string[], codes: string[]) => void;
}): PlaceChoices {
  const [kept, setKept] = useState<Record<string, Ticks>>({});
  const listsOf = useCallback(
    (cc: string) => areaListsOf(areas, cc, locale),
    [areas, locale],
  );
  const ticksFor = useCallback(
    (cc: string) =>
      kept[cc] ??
      ticksOf(
        codes.filter((code) => countryOfArea(code) === cc),
        listsOf(cc),
      ),
    [kept, codes, listsOf],
  );
  const setTicks = (cc: string, ticks: Ticks, list = [...countries]) => {
    setKept((now) => ({ ...now, [cc]: ticks }));
    onChange(list, [
      ...codes.filter((code) => countryOfArea(code) !== cc),
      ...codesOf(listsOf(cc), ticks),
    ]);
  };
  return {
    countries,
    listsOf,
    ticksFor,
    tickCountry: (cc, on) => {
      const list = on
        ? [...countries.filter((c) => c !== cc), cc]
        : countries.filter((c) => c !== cc);
      if (!on) {
        // A country unticked forgets its regions: ticked again, it is the whole country again.
        setKept((now) =>
          Object.fromEntries(Object.entries(now).filter(([c]) => c !== cc)),
        );
        onChange(
          list,
          codes.filter((code) => countryOfArea(code) !== cc),
        );
      } else onChange(list, [...codes]);
    },
    tickArea: (cc, kind, code, on) =>
      setTicks(cc, tickArea(kind, code, on, listsOf(cc), ticksFor(cc))),
    tickAllAreas: (cc, on) => setTicks(cc, tickAllAreas(listsOf(cc), on)),
    pickArea: (code) => {
      const cc = countryOfArea(code);
      const ticked = countries.includes(cc);
      setTicks(
        cc,
        pickArea(code, listsOf(cc), ticksFor(cc), ticked),
        ticked ? [...countries] : [...countries, cc],
      );
    },
  };
}
