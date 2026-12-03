"use client";

import { useFormatter } from "next-intl";
import type { Dropped, LoadedPile } from "@/features/offer-pile";
import { useResultsWords } from "../card/use-words";
import { useReasons } from "./use-reasons";

// Numbers grouped as the legacy wrote them: 1.234 in Spanish too, which Intl leaves as 1234 by default.
const GROUPED = { useGrouping: "always" } as const;

// With `dbg` in the address (spec FR-9): why the filters left out each offer, the first 300.
const SHOWN = 300;

export function DroppedBox({
  dropped,
  locale,
  degrees,
}: {
  dropped: readonly Dropped[];
  locale: string;
  degrees: LoadedPile["catalogues"]["degrees"];
}) {
  const t = useResultsWords();
  const format = useFormatter();
  const { reason } = useReasons(locale, degrees);
  return (
    <section
      id="debug"
      className="rounded-lg border border-dashed border-border p-4 text-sm"
      aria-labelledby="dropped"
    >
      <h2 id="dropped" className="font-medium">
        {t("droppedOffers", { count: format.number(dropped.length, GROUPED) })}
      </h2>
      <ul className="mt-2 flex flex-col gap-1 font-mono text-xs">
        {dropped.slice(0, SHOWN).map(({ offer, verdict }, i) => (
          <li key={`${offer.id}-${i}`}>
            [{verdict.stage}] {offer.t} — {offer.c || "?"} — {reason(verdict)}
          </li>
        ))}
      </ul>
    </section>
  );
}
