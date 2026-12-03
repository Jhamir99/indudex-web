"use client";

import { useFormatter } from "next-intl";
import type { LoadedPile } from "@/features/offer-pile";
import { useResultsWords } from "../card/use-words";
import { useReasons } from "./use-reasons";

// Numbers grouped as the legacy wrote them: 1.234 in Spanish too, which Intl leaves as 1234 by default.
const GROUPED = { useGrouping: "always" } as const;

// Zero results (spec FR-9): out of how many, how many each stage left out (only those that left some out), and how to
// loosen the filters.
export function EmptyState({
  total,
  stages,
  locale,
  degrees,
}: {
  total: number;
  stages: Record<string, number>;
  locale: string;
  degrees: LoadedPile["catalogues"]["degrees"];
}) {
  const t = useResultsWords();
  const format = useFormatter();
  const { stage } = useReasons(locale, degrees);
  const counted = Object.entries(stages).filter(([, count]) => count > 0);
  return (
    <section
      className="rounded-lg border border-border p-4 md:p-6"
      aria-labelledby="no-results"
    >
      <h2
        id="no-results"
        className="font-wide text-lg font-semibold stretch-figure"
      >
        {t("noneMatch", { total: format.number(total, GROUPED) })}
      </h2>
      {counted.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-sm">
          {counted.map(([name, count]) => (
            <li key={name} className="flex gap-2">
              <span className="min-w-12 text-right font-medium tabular-nums">
                {format.number(count, GROUPED)}
              </span>
              <span className="text-muted-foreground">{stage(name)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-sm">{t("loosen")}</p>
    </section>
  );
}
