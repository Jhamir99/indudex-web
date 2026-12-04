"use client";

import { useTranslations } from "next-intl";
import {
  MAX_PAY_THOUSANDS,
  MODES,
  type Mode,
  POSTED_STEPS,
  type Posted,
} from "@/shared/plate/profile";
import { Input } from "@/shared/ui/input";
import type { Filters } from "../panel/use-filters";
import { TickRow } from "@/shared/ui/tick-row";
import { OptionGroup, OptionsGroup } from "@/shared/ui/option-group";

// Date posted, work mode, contract and pay (spec FR-11 to FR-13).

export function PostedSection({ filters }: { filters: Filters }) {
  const t = useTranslations("Filters");
  const options = POSTED_STEPS.map((days) => ({
    value: String(days) as `${Posted}`,
    label: !days
      ? t("anyTime")
      : days === 1
        ? t("lastDay")
        : t("lastDays", { count: days }),
  }));
  return (
    <OptionGroup
      label={t("datePosted")}
      options={options}
      value={String(filters.profile.posted) as `${Posted}`}
      onChange={(value) => filters.choose({ posted: Number(value) as Posted })}
    />
  );
}

const MODE_KEYS = {
  onsite: "onsite",
  hybrid: "hybrid",
  remote: "remoteWork",
} as const;
export function ModeSection({ filters }: { filters: Filters }) {
  const t = useTranslations("Filters");
  return (
    <OptionsGroup
      label={t("workMode")}
      options={MODES.map((mode) => ({
        value: mode,
        label: t(MODE_KEYS[mode]),
      }))}
      values={filters.profile.modes}
      onChange={(modes: Mode[]) => filters.choose({ modes })}
    />
  );
}

export function ContractSection({ filters }: { filters: Filters }) {
  const t = useTranslations("Filters");
  return (
    <TickRow
      checked={filters.profile.noTemp}
      onChange={(noTemp) => filters.choose({ noTemp })}
    >
      {t("hideTemporary")}
    </TickRow>
  );
}

// Thousands of euros a year, 0 to 999 (the plate's range): more is kept at 999, not dropped.
export const payOf = (typed: string): number => {
  const thousands = Math.floor(Number(typed));
  if (!Number.isFinite(thousands) || thousands < 0) return 0;
  return Math.min(thousands, MAX_PAY_THOUSANDS);
};

export function PaySection({ filters }: { filters: Filters }) {
  const t = useTranslations("Filters");
  const { profile } = filters;
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground">{t("salaryUnit")}</span>
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_PAY_THOUSANDS}
          value={profile.minPay || ""}
          aria-label={t("minimumSalary")}
          className="h-11 max-w-40 md:h-9"
          onChange={(event) =>
            filters.choose({ minPay: payOf(event.currentTarget.value) })
          }
        />
      </label>
      <TickRow
        checked={profile.payStated}
        onChange={(payStated) => filters.choose({ payStated })}
      >
        {t("payStated")}
      </TickRow>
    </div>
  );
}
