"use client";

import { useTranslations } from "next-intl";
import { DISTANCES } from "@/features/offer-pile";

// The distance around the towns typed (spec FR-4): shown only when the words name a town.
export function DistancePill({
  km,
  onChange,
}: {
  km: number;
  onChange: (km: number) => void;
}) {
  const t = useTranslations("SearchPage");
  return (
    <label className="flex h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm">
      <span className="text-muted-foreground">{t("distance")}</span>
      <select
        value={km}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        className="bg-transparent font-medium focus-visible:outline-none"
      >
        {DISTANCES.map((distance) => (
          <option key={distance} value={distance}>
            {t("distanceKm", { km: distance })}
          </option>
        ))}
      </select>
    </label>
  );
}
