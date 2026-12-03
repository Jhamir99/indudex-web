"use client";

import { useCallback, useEffect, useRef } from "react";
import { hashOf, readSearchAddress, replaceHash } from "@/features/offer-pile";
import type { Filters } from "./use-filters";

// When a choice in the panel is searched (spec FR-15; the legacy's SearchPage): when the panel closes or Search is
// pressed, and, when results are on screen, 400 ms after the last change (users took a list that did not move for
// filters that did not work). Searching writes the plate and the regions into the address, replacing the entry.

export const PAUSE_MS = 400;

// The address with the panel's code and regions, the words, the distance and the box asking why kept; the newest
// offers no longer asked for once a filter is set.
export function hashWithChoices(
  hash: string,
  code: string,
  areas: readonly string[],
): string {
  const address = readSearchAddress(hash);
  return hashOf({
    p: code,
    q: address.q,
    r: address.r !== 100 ? String(address.r) : "",
    a: areas.join(","),
    all: !code && address.all ? "1" : "",
    co: address.co ? "1" : "",
    dbg: address.dbg ? "1" : "",
  });
}

export function useSearchChoices(
  filters: Filters,
  resultsShown: boolean,
  write = replaceHash,
) {
  // The panel as last drawn, for the search started when the panel closes.
  const latest = useRef(filters);
  useEffect(() => {
    latest.current = filters;
  });

  const searchChoices = useCallback(() => {
    const now = latest.current;
    if (!now.pending) return;
    now.settle();
    write(hashWithChoices(window.location.hash, now.code, now.areas));
  }, [write]);

  useEffect(() => {
    if (!filters.pending || !resultsShown) return;
    const timer = setTimeout(searchChoices, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [
    filters.pending,
    filters.profile,
    filters.areas,
    resultsShown,
    searchChoices,
  ]);

  return searchChoices;
}
