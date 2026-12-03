"use client";

import { useState } from "react";
import type { Offer } from "@/features/offer-pile";
import { markSeen } from "../marks/marks";
import { titleOf, untranslated } from "../words/card-words";
import { useResultsWords } from "./use-words";

// Only an http(s) address is a link: the offer at its source.
export const sourceAddress = (offer: Offer): string | null =>
  /^https?:\/\//i.test(offer.u) ? offer.u : null;

// A card's title (spec FR-3): in the page's language, linking to the offer at its source (a new tab, no referrer);
// "Show original" when it is a translation, "Untranslated" when its source asks for it. Following the link, by a click
// or the middle button, marks the offer seen (FR-8).
export function Title({
  offer,
  locale,
  headingId,
}: {
  offer: Offer;
  locale: string;
  headingId: string;
}) {
  const t = useResultsWords();
  const [original, setOriginal] = useState(false);
  const [why, setWhy] = useState(false);
  const { shown, translated } = titleOf(offer, locale);
  const text = original ? offer.t : shown;
  const href = sourceAddress(offer);
  const follow = () => markSeen(offer.id);
  return (
    <div className="min-w-0 flex-1">
      <h3
        id={headingId}
        className="font-wide text-base leading-snug font-semibold stretch-figure md:text-lg"
      >
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline focus-visible:underline"
            onClick={follow}
            onAuxClick={(event) => {
              if (event.button === 1) follow();
            }}
          >
            {text}
          </a>
        ) : (
          text
        )}
      </h3>
      {translated ? (
        <button
          type="button"
          aria-pressed={original}
          className="mt-1 min-h-11 text-xs text-muted-foreground hover:text-foreground md:min-h-6"
          onClick={() => setOriginal((now) => !now)}
        >
          {original ? t("showTranslation") : t("showOriginal")}
        </button>
      ) : untranslated(offer, locale) ? (
        <>
          <button
            type="button"
            aria-expanded={why}
            className="mt-1 min-h-11 text-xs text-muted-foreground hover:text-foreground md:min-h-6"
            onClick={() => setWhy((now) => !now)}
          >
            {t("untranslated")}
          </button>
          {why && (
            <p className="text-xs text-muted-foreground">
              {t("untranslatedWhy")}
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}
