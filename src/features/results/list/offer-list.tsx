"use client";

import { useFormatter } from "next-intl";
import type {
  LoadedPile,
  OfferView,
  SearchResult,
} from "@/features/offer-pile";
import { Button } from "@/shared/ui/button";
import { OfferCard } from "../card/offer-card";
import { useResultsWords } from "../card/use-words";
import { useAutoPress, useShowMore } from "./use-show-more";

// Numbers grouped as the legacy wrote them: 1.234 in Spanish too, which Intl leaves as 1234 by default.
const GROUPED = { useGrouping: "always" } as const;

// The list (spec FR-1, FR-2): the employers' own offers, then the intermediaries' after a line of their own; forty at
// a time, Show more for the next forty, pressing itself as the visitor nears it. A words-only search holds a page of
// the whole pile: Show more past it fetches the next page (`more`), never while one downloads.
export function OfferList({
  result,
  view,
  loading,
  more,
  pile,
  locale,
}: {
  result: SearchResult;
  view: OfferView;
  loading: boolean;
  more: () => Promise<void>;
  pile: Pick<LoadedPile, "index" | "catalogues">;
  locale: string;
}) {
  const t = useResultsWords();
  const format = useFormatter();
  const { count, more: showMore } = useShowMore(result.key);
  const all = [...view.offers, ...view.via];
  const notFetched = result.words
    ? result.words.numbers.length - result.words.next
    : 0;
  const left = all.length - Math.min(count, all.length) + notFetched;
  const press = () => {
    if (loading) return;
    if (count >= all.length && notFetched > 0) void more();
    showMore();
  };
  const button = useAutoPress(press, left > 0 && !loading);
  const viaCount = result.words ? result.words.via : view.via.length;
  const own = view.offers.slice(0, count);
  const theirs = view.via.slice(0, Math.max(0, count - view.offers.length));
  const towns = result.reading.towns;
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {own.map((offer) => (
          <OfferCard
            key={offer.id}
            offer={offer}
            locale={locale}
            pile={pile}
            typedTowns={towns}
          />
        ))}
      </ul>
      {view.via.length > 0 && count >= view.offers.length && (
        <>
          <p className="pt-2 font-head text-xs tracking-wide text-muted-foreground uppercase">
            {t("viaIntermediaries", {
              count: format.number(viaCount, GROUPED),
            })}
          </p>
          <ul className="flex flex-col gap-3">
            {theirs.map((offer) => (
              <OfferCard
                key={offer.id}
                offer={offer}
                locale={locale}
                pile={pile}
                typedTowns={towns}
              />
            ))}
          </ul>
        </>
      )}
      {left > 0 && (
        <Button
          ref={button}
          type="button"
          variant="outline"
          className="min-h-11 self-center"
          disabled={loading}
          onClick={press}
        >
          {t("showMore", { count: format.number(left, GROUPED) })}
        </Button>
      )}
    </div>
  );
}
