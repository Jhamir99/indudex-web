"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { components } from "@/lib/api/schema";
import { countryName } from "@/shared/labels";
import { Input } from "@/shared/ui/input";
import { TickRow } from "@/shared/ui/tick-row";
import { areaHits, type Lists, type Ticks } from "./area-lists";

// The places picker (the legacy's components/places/PlacePicker.tsx, which the search's panel and the Index both drew):
// the countries given, in their order; a ticked country's regions and provinces in use; a search box that finds a
// country, a region or a province by a word's start. What a tick does is the caller's (`PlaceChoices`): 005's filters
// keep it in the profile, 010's Index in its address.

export interface PlaceChoices {
  // The countries ticked.
  countries: readonly string[];
  listsOf: (cc: string) => Lists;
  ticksFor: (cc: string) => Ticks;
  tickCountry: (cc: string, on: boolean) => void;
  tickArea: (
    cc: string,
    kind: "region" | "province",
    code: string,
    on: boolean,
  ) => void;
  tickAllAreas: (cc: string, on: boolean) => void;
  // A region or province found by the search box: its country ticked with it.
  pickArea: (code: string) => void;
}

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const startsAWord = (name: string, typed: string) =>
  ` ${fold(name).replace(/[^\p{L}\p{N}]+/gu, " ")}`.includes(
    ` ${fold(typed).trim()}`,
  );

export function PlacePicker({
  choices,
  countries,
  regions,
  locale,
}: {
  choices: PlaceChoices;
  // The countries to list, in the order to show them.
  countries: readonly string[];
  regions: components["schemas"]["PublishedRegions"];
  locale: string;
}) {
  const t = useTranslations("Places");
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const name = (cc: string) => countryName(cc, locale);

  const hits = typed.trim()
    ? [
        ...countries
          .filter((cc) => startsAWord(name(cc), typed))
          .map((cc) => ({ code: cc, label: name(cc), country: true })),
        ...areaHits(regions, typed, {
          fold,
          countryName: name,
          locale,
        }).map((hit) => ({
          code: hit.code,
          label: `${hit.name} · ${hit.place}`,
          country: false,
        })),
      ].slice(0, 12)
    : [];

  const toggleOpen = (cc: string) =>
    setOpen((now) => {
      const next = new Set(now);
      if (next.has(cc)) next.delete(cc);
      else next.add(cc);
      return next;
    });

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        value={typed}
        onChange={(event) => setTyped(event.currentTarget.value)}
        placeholder={t("searchPlaces")}
        aria-label={t("searchPlaces")}
        className="h-11 md:h-9"
      />
      {typed.trim() && (
        <ul className="flex flex-col" aria-label={t("searchPlaces")}>
          {hits.length ? (
            hits.map((hit) => (
              <li key={hit.code}>
                <button
                  type="button"
                  className="min-h-11 w-full rounded-md px-2 text-left text-sm hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-9"
                  onClick={() => {
                    if (hit.country) choices.tickCountry(hit.code, true);
                    else {
                      choices.pickArea(hit.code);
                      setOpen((now) =>
                        new Set(now).add(hit.code.slice(0, 2).toLowerCase()),
                      );
                    }
                    setTyped("");
                  }}
                >
                  {hit.label}
                </button>
              </li>
            ))
          ) : (
            <li className="px-2 text-sm text-muted-foreground">
              {t("nothingMatches")}
            </li>
          )}
        </ul>
      )}
      <div
        className="max-h-80 overflow-y-auto pr-1"
        role="group"
        aria-label={t("places")}
      >
        {countries.map((cc) => {
          const ticked = choices.countries.includes(cc);
          const lists = choices.listsOf(cc);
          const ticks = choices.ticksFor(cc);
          const unfolded = open.has(cc);
          return (
            <div key={cc}>
              <div className="flex items-center gap-2">
                <TickRow
                  checked={ticked}
                  onChange={(on) => choices.tickCountry(cc, on)}
                >
                  {name(cc)}
                </TickRow>
                {ticked && lists.regions.length > 1 && (
                  <button
                    type="button"
                    className="min-h-11 rounded-md px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground aria-expanded:text-foreground md:min-h-9"
                    aria-expanded={unfolded}
                    onClick={() => toggleOpen(cc)}
                  >
                    {t("regionsOf", { country: name(cc) })}
                  </button>
                )}
              </div>
              {ticked && unfolded && lists.regions.length > 1 && (
                <div
                  className="ml-7 border-l border-border pl-3"
                  role="group"
                  aria-label={t("regionsOf", { country: name(cc) })}
                >
                  <TickRow
                    checked={ticks.regions.size === lists.regions.length}
                    onChange={(on) => choices.tickAllAreas(cc, on)}
                  >
                    {t("allRegions")}
                  </TickRow>
                  {lists.regions.map(([region, regionName]) => {
                    const provinces = lists.provinces.filter(([code]) =>
                      code.startsWith(region),
                    );
                    const regionTicked = ticks.regions.has(region);
                    return (
                      <div key={region}>
                        <TickRow
                          checked={regionTicked}
                          onChange={(on) =>
                            choices.tickArea(cc, "region", region, on)
                          }
                        >
                          {regionName}
                        </TickRow>
                        {regionTicked &&
                          provinces.length > 1 &&
                          ticks.regions.size < lists.regions.length && (
                            <div className="ml-7 border-l border-border pl-3">
                              {provinces.map(([province, provinceName]) => (
                                <TickRow
                                  key={province}
                                  checked={ticks.provinces.has(province)}
                                  onChange={(on) =>
                                    choices.tickArea(
                                      cc,
                                      "province",
                                      province,
                                      on,
                                    )
                                  }
                                >
                                  {provinceName}
                                </TickRow>
                              ))}
                            </div>
                          )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
