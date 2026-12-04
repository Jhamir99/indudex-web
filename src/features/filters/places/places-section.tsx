"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { LoadedPile } from "@/features/offer-pile";
import { countryName } from "@/shared/labels";
import { PlacePicker } from "@/shared/places/place-picker";
import { TickRow } from "@/shared/ui/tick-row";
import type { Filters } from "../panel/use-filters";

// The places section (spec FR-6; the legacy's PlacePicker): the countries with offers by name in the page's language,
// the ones ticked when the panel opened first, drawn by the shared picker (src/shared/places/, which the Index draws
// too) over the panel's choices; then Remote.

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
  const { profile } = filters;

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

  return (
    <div className="flex flex-col gap-3">
      <PlacePicker
        choices={{ ...filters, countries: profile.countries }}
        countries={countries}
        regions={pile.regions}
        locale={locale}
      />
      <TickRow
        checked={profile.remote}
        onChange={(on) => filters.choose({ remote: on })}
      >
        {t("remote")}
      </TickRow>
    </div>
  );
}
