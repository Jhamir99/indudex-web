"use client";

import { useState } from "react";
import type { LoadedPile } from "@/features/offer-pile";
import { useResultsWords } from "./card/use-words";

// When the offers were updated (spec FR-10; AGENTS.md: the UI says when the pile was last rebuilt): always at the foot
// of the results, and a warning when the sources were read more than two days before.
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const OLD_DAYS = 2;

export function ago(at: string, locale: string, now: number): string {
  const hours = Math.max(0, Math.round((now - Date.parse(at)) / HOUR_MS));
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  return hours < 24
    ? format.format(-hours, "hour")
    : format.format(-Math.round(hours / 24), "day");
}

export function UpdateLine({
  index,
  locale,
  now,
}: {
  index: Pick<LoadedPile["index"], "generated_at" | "crawled_at">;
  locale: string;
  now?: number;
}) {
  const t = useResultsWords();
  // The time the line was first drawn: a render reads no clock (React's rules).
  const [drawnAt] = useState(() => Date.now());
  const at = now ?? drawnAt;
  const readDays = Math.floor(
    (at - Date.parse(index.crawled_at || index.generated_at)) / DAY_MS,
  );
  return (
    <footer className="flex flex-col gap-1 border-t border-border pt-3 text-sm text-muted-foreground">
      <p>
        {t("updated", { ago: ago(index.generated_at, locale, at) })} ·{" "}
        {t("everyLinks")}
      </p>
      {readDays > OLD_DAYS && (
        <p className="text-foreground">
          {t("sourcesOld", { count: readDays })}
        </p>
      )}
    </footer>
  );
}
