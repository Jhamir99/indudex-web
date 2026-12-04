"use client";

import { useSyncExternalStore } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";

// "464,837 offers, rebuilt 4 Dec, 09:12 CET." (spec FR-3): in the zone the publications run in (Europe/Madrid) in the
// server's HTML and the first render, then in the reader's own once the page is theirs (CLAUDE.md: what only the
// browser knows is drawn after hydration).
export const PUBLISHING_ZONE = "Europe/Madrid";
const readerZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const unchanging = () => () => {};

export function rebuiltText(at: string, locale: string, timeZone: string) {
  const day = new Date(at);
  return Number.isNaN(day.getTime())
    ? ""
    : new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone,
        timeZoneName: "short",
      }).format(day);
}

export function RebuiltAt({
  generatedAt,
  offers,
}: {
  generatedAt: string;
  offers: number;
}) {
  const t = useTranslations("About");
  const format = useFormatter();
  const locale = useLocale();
  const zone = useSyncExternalStore(
    unchanging,
    readerZone,
    () => PUBLISHING_ZONE,
  );
  return (
    <>
      {t("sourcesRebuilt", {
        n: format.number(offers, { useGrouping: "always" }),
        when: rebuiltText(generatedAt, locale, zone),
      })}
    </>
  );
}
