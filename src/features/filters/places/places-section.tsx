"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { LoadedPile } from "@/features/offer-pile";
import { Input } from "@/shared/ui/input";
import { countryName } from "@/shared/labels";
import type { Filters } from "../panel/use-filters";
import { TickRow } from "../panel/tick-row";
import { areaHits } from "./area-lists";

// The places section (spec FR-6; the legacy's PlacePicker): the countries with offers by name in the page's language,
// the ones ticked when the panel opened first; Remote; a ticked country's regions and provinces in use; a search box
// that finds a country, a region or a province by a word's start.

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const startsAWord = (name: string, typed: string) =>
  ` ${fold(name).replace(/[^\p{L}\p{N}]+/gu, " ")}`.includes(
    ` ${fold(typed).trim()}`,
  );

export function PlacesSection({
  filters,
  pile,
  locale,
  leading,
}: {
  filters: Filters;
  pile: LoadedPile;
  locale: string;
  // The countries ticked when the panel opened: they lead the list, and ticking more does not move them.
  leading: readonly string[];
}) {
  const t = useTranslations("Filters");
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const { profile } = filters;
  const name = (cc: string) => countryName(cc, locale);

  const countries = useMemo(() => {
    const withOffers = Object.keys(pile.index.counts.by_country).filter(
      (cc) => cc !== "xx" && cc !== "zz",
    );
    const all = [...new Set([...withOffers, ...profile.countries])];
    const collator = new Intl.Collator(locale);
    const lead = (cc: string) => (leading.includes(cc) ? 0 : 1);
    return all.sort(
      (a, b) =>
        lead(a) - lead(b) ||
        collator.compare(countryName(a, locale), countryName(b, locale)),
    );
  }, [pile, profile.countries, leading, locale]);

  const hits = typed.trim()
    ? [
        ...countries
          .filter((cc) => startsAWord(name(cc), typed))
          .map((cc) => ({ code: cc, label: name(cc), country: true })),
        ...areaHits(pile.regions, typed, {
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
                    if (hit.country) filters.tickCountry(hit.code, true);
                    else {
                      filters.pickArea(hit.code);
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
          const ticked = profile.countries.includes(cc);
          const lists = filters.listsOf(cc);
          const ticks = filters.ticksFor(cc);
          const unfolded = open.has(cc);
          return (
            <div key={cc}>
              <div className="flex items-center gap-2">
                <TickRow
                  checked={ticked}
                  onChange={(on) => filters.tickCountry(cc, on)}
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
                    onChange={(on) => filters.tickAllAreas(cc, on)}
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
                            filters.tickArea(cc, "region", region, on)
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
                                    filters.tickArea(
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
      <TickRow
        checked={profile.remote}
        onChange={(on) => filters.choose({ remote: on })}
      >
        {t("remote")}
      </TickRow>
    </div>
  );
}
