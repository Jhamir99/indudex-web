"use client";

import { useId } from "react";
import type { Catalogues, LoadedPile, Offer } from "@/features/offer-pile";
import { cn } from "@/shared/lib/utils";
import { useSeen } from "../marks/use-marks";
import { titleOf } from "../words/card-words";
import {
  DetailRows,
  DetailsButton,
  hasDetails,
  useDetailRows,
} from "./details";
import { MetaLine } from "./meta-line";
import { ShareButton } from "./share-button";
import { Tags } from "./tags";
import { sourceAddress, Title } from "./title";
import { useDetails } from "./use-details";
import { useResultsWords } from "./use-words";

// An offer's card (spec FR-3 to FR-8): the title linking to the offer at its source, Share at its right; the
// employer, the town and the age; the tags; Details for the rest. Drawn as viewed when the visitor opened its page
// before, on this device. The advert's own text is never shown.
export function OfferCard({
  offer,
  locale,
  pile,
  typedTowns = [],
}: {
  offer: Offer;
  locale: string;
  // Only what a card reads: the sources' credits and the degrees' names (011's page sends no more to the browser).
  pile: {
    index: Pick<LoadedPile["index"], "sources">;
    catalogues: Pick<Catalogues, "degrees">;
  };
  typedTowns?: readonly { lat: number; lon: number }[];
}) {
  const t = useResultsWords();
  const id = useId();
  const seen = useSeen(offer.id);
  const available = hasDetails(offer);
  const { open, toggle, onCard } = useDetails(offer.id, available);
  const rows = useDetailRows(offer, locale, pile.catalogues.degrees);
  const href = sourceAddress(offer);
  const { shown } = titleOf(offer, locale);
  return (
    <li
      aria-labelledby={`${id}-title`}
      onClick={onCard}
      className={cn(
        "rounded-lg border border-border bg-background p-4 transition-colors md:p-5",
        available && "cursor-pointer hover:border-foreground/30",
        seen && "bg-muted/60",
      )}
    >
      <div className="flex items-start gap-2">
        <Title offer={offer} locale={locale} headingId={`${id}-title`} />
        {href && <ShareButton offer={offer} title={shown} />}
      </div>
      <div className="mt-1 flex flex-col gap-2">
        <MetaLine offer={offer} locale={locale} typedTowns={typedTowns} />
        <div className="flex flex-wrap items-center gap-2">
          <Tags offer={offer} locale={locale} sources={pile.index.sources} />
          {seen && (
            <span className="text-xs font-medium text-muted-foreground">
              {t("viewed")}
            </span>
          )}
          {available && (
            <DetailsButton
              open={open}
              controls={`${id}-details`}
              title={shown}
              onClick={toggle}
            />
          )}
        </div>
      </div>
      {open && <DetailRows id={`${id}-details`} rows={rows} />}
    </li>
  );
}
