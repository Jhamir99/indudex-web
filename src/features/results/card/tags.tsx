"use client";

import type { LoadedPile, Offer } from "@/features/offer-pile";
import { contractText, hoursText, payText } from "../words/card-words";
import { useResultsWords } from "./use-words";

// Adzuna's terms want each of its offers labelled "Jobs by Adzuna", both words linking to Adzuna's site in the offer's
// country; the spaces cannot break, or the tag would drop them.
const ADZUNA: Record<string, string> = {
  es: "adzuna.es",
  de: "adzuna.de",
  fr: "adzuna.fr",
  nl: "adzuna.nl",
  it: "adzuna.it",
  at: "adzuna.at",
  pl: "adzuna.pl",
  be: "adzuna.be",
  ch: "adzuna.ch",
  gb: "adzuna.co.uk",
};

const TAG = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs";
const MODE_KEYS = { o: "onsite", h: "hybrid", r: "remote" } as const;

export function SourceTag({
  offer,
  sources,
}: {
  offer: Offer;
  sources: LoadedPile["index"]["sources"];
}) {
  const t = useResultsWords();
  if (offer.s === "adzuna") {
    const host = `https://www.${ADZUNA[offer.cc] ?? "adzuna.co.uk"}/`;
    return (
      <span className={`${TAG} border border-border`}>
        <a
          href={host}
          target="_blank"
          rel="noopener noreferrer"
          className="underline-offset-2 hover:underline"
        >
          Jobs
        </a>
        {" by "}
        <a
          href={host}
          target="_blank"
          rel="noopener noreferrer"
          className="underline-offset-2 hover:underline"
        >
          Adzuna
        </a>
      </span>
    );
  }
  // An agency's offer read on its own site is "via agency site", not "via employer site" (the legacy's owner).
  const source =
    offer.ag && offer.s === "careers"
      ? t("agencySite")
      : (sources[offer.s]?.short ?? offer.s);
  return (
    <span className={`${TAG} border border-border`}>
      {t("viaSource", { source })}
    </span>
  );
}

// A card's tags (spec FR-5): the source, then what the offer states of its pay, work mode, contract, working time and
// years asked.
export function Tags({
  offer,
  locale,
  sources,
}: {
  offer: Offer;
  locale: string;
  sources: LoadedPile["index"]["sources"];
}) {
  const t = useResultsWords();
  const facts = [
    offer.p
      ? { key: "pay", text: payText(offer.p, locale, t), strong: true }
      : null,
    offer.w ? { key: "mode", text: t(MODE_KEYS[offer.w]) } : null,
    { key: "contract", text: contractText(offer.ct, t) },
    { key: "hours", text: hoursText(offer.wt, t) },
    offer.y ? { key: "years", text: t("asksYears", { count: offer.y }) } : null,
  ].filter((fact): fact is { key: string; text: string; strong?: boolean } =>
    Boolean(fact?.text),
  );
  return (
    <p className="flex flex-wrap gap-2">
      <SourceTag offer={offer} sources={sources} />
      {facts.map((fact) => (
        <span
          key={fact.key}
          className={`${TAG} ${fact.strong ? "bg-primary/10 font-medium text-foreground" : "bg-muted text-foreground"}`}
        >
          {fact.text}
        </span>
      ))}
    </p>
  );
}
