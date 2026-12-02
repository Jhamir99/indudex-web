import type { Posted } from "@/shared/plate/profile";
import { dayBefore } from "../judge/order";
import type { Offer } from "../pile/pile-files";
import { matchesWords } from "../words/words";
import { inAreas } from "./areas";

// What the results show of a search already downloaded and judged (FR-15; the legacy's view.ts), with no request: the
// regions or provinces chosen, the posting window, then the words. An offer whose page names no day counts from the
// first day the crawler had it (`fs`); with neither, it stays.

export type NarrowStage = "REGION" | "POSTED" | "WORDS";

export type Narrowed = {
  offers: Offer[];
  // How many each of the three stages left out.
  left: Record<NarrowStage, number>;
};

export function narrow(
  offers: readonly Offer[],
  {
    areas,
    posted,
    words,
    countryName,
    now = Date.now(),
  }: {
    areas: readonly string[];
    posted: Posted;
    words: readonly string[];
    countryName: (cc: string) => string;
    now?: number;
  },
): Narrowed {
  const since = posted ? dayBefore(posted, now) : "";
  const inPlace = offers.filter((offer) => inAreas(offer, areas));
  const inDate = inPlace.filter((offer) => {
    const day = offer.d || offer.fs;
    return !since || !day || day >= since;
  });
  const shown = inDate.filter((offer) =>
    matchesWords(offer, words, countryName),
  );
  return {
    offers: shown,
    left: {
      REGION: offers.length - inPlace.length,
      POSTED: inPlace.length - inDate.length,
      WORDS: inDate.length - shown.length,
    },
  };
}
