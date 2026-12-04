"use client";

import { useFormatter, useTranslations } from "next-intl";
import { RollingNumber } from "./rolling-number";

// How many offers the site lists, under the first page's title (spec FR-2): the figures turn while the pile loads
// and land on the number; with no pile (it failed), no number and no words.
const GROUPED = { useGrouping: "always" } as const;
// The shape the figures turn in before the number is known: today's count has six figures.
const GUESS = "000,000";

export function OfferCount({
  offers,
  failed = false,
}: {
  // The pile's offers; null while it loads.
  offers: number | null;
  failed?: boolean;
}) {
  const t = useTranslations("Home");
  const format = useFormatter();
  const text = failed
    ? ""
    : offers === null
      ? null
      : format.number(offers, GROUPED);
  return (
    <p className="flex flex-wrap items-baseline justify-center gap-x-2.5 font-wide text-muted-foreground stretch-figure md:justify-start">
      <RollingNumber
        text={text}
        guess={GUESS}
        className="text-3xl font-semibold text-foreground stretch-display tabular-nums md:text-4xl"
      />
      {/* A real space, not only the gap: screen readers and search engines read "464,837 offers listed". */}
      {!failed && " "}
      {!failed && (
        <span className="text-lg md:text-xl">
          {t("offersListed", { count: offers ?? 0 })}
        </span>
      )}
    </p>
  );
}
