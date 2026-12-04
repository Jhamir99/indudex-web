"use client";

import { useTranslations } from "next-intl";
import type { LoadedPile } from "@/features/offer-pile";
import {
  type Level,
  MAX_YEARS_STEPS,
  type MaxYears,
} from "@/shared/plate/profile";
import { labelOf } from "@/shared/labels";
import type { Filters } from "../panel/use-filters";
import { OptionGroup } from "@/shared/ui/option-group";

// Experience (spec FR-8): the level, named as the seniority catalogue names it, and "Up to N years" in the plate's
// steps.
export function ExperienceSection({
  filters,
  pile,
  locale,
}: {
  filters: Filters;
  pile: LoadedPile;
  locale: string;
}) {
  const t = useTranslations("Filters");
  const { profile } = filters;
  const levels = pile.catalogues.seniority.levels.map((level) => ({
    value: level.id as Level,
    label: labelOf(level, locale),
  }));
  const years = MAX_YEARS_STEPS.map((step) => ({
    value: String(step ?? "") as `${Exclude<MaxYears, null>}` | "",
    label: step ? t("years", { count: step }) : t("anyYears"),
  }));
  return (
    <div className="flex flex-col gap-4">
      <OptionGroup
        label={t("experienceLevel")}
        options={levels}
        value={profile.level}
        onChange={(level) => filters.choose({ level })}
      />
      <div className="flex flex-col gap-2">
        <span className="text-sm text-muted-foreground">{t("upTo")}</span>
        <OptionGroup
          label={t("upTo")}
          options={years}
          value={
            String(profile.maxYears ?? "") as (typeof years)[number]["value"]
          }
          onChange={(value) =>
            filters.choose({
              maxYears: value ? (Number(value) as MaxYears) : null,
            })
          }
        />
      </div>
    </div>
  );
}
