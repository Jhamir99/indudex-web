"use client";

import type { Offer } from "@/features/offer-pile";
import { Link } from "@/i18n/navigation";
import { ageText, townLine } from "../words/card-words";
import { useResultsWords } from "./use-words";

// Under a card's title (spec FR-4): the employer (linking to its row in the Index, its panel open: 010 FR-9; the
// address written here, as the directory's `employerAddress` writes it, so the two features do not import each other),
// the town and its country
// (opening Google Maps at the offer's position, on the visitor's click only), how long ago it was posted. Its links are
// 24 px high (WCAG 2.2's target size: the employer's and the town's side by side, found by axe on a phone).
export function MetaLine({
  offer,
  locale,
  typedTowns,
  now,
}: {
  offer: Offer;
  locale: string;
  typedTowns: readonly { lat: number; lon: number }[];
  now?: number;
}) {
  const t = useResultsWords();
  const town = townLine(offer, locale, typedTowns, t);
  const age = ageText(offer.d || offer.fs, locale, now);
  const mapped = !offer.m?.length && offer.ci && offer.g;
  const bits = [
    offer.c ? (
      <Link
        key="employer"
        href={`/directory#employer/${encodeURIComponent(offer.c)}`}
        className="inline-block py-0.5 underline decoration-from-font underline-offset-2 hover:text-foreground"
      >
        {offer.c}
      </Link>
    ) : null,
    town ? (
      mapped && offer.g ? (
        <a
          key="town"
          href={`https://www.google.com/maps/search/?api=1&query=${offer.g[0]},${offer.g[1]}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("openInMaps", { town })}
          className="inline-block py-0.5 underline decoration-from-font underline-offset-2 hover:text-foreground"
        >
          {town}
        </a>
      ) : (
        <span key="town">{town}</span>
      )
    ) : null,
    age ? <span key="age">{age}</span> : null,
  ].filter(Boolean);
  return (
    <p className="flex flex-wrap gap-x-2 text-sm text-muted-foreground">
      {bits.map((bit, i) => (
        <span key={i} className="flex gap-x-2">
          {i > 0 && <span aria-hidden="true">·</span>}
          {bit}
        </span>
      ))}
    </p>
  );
}
