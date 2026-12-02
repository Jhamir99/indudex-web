"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocationHash } from "@/shared/use-location-hash";
import { createOfferSearch, type SearchState } from "./run-search";
import { type OfferView, viewOf } from "./view";

// The search's state for a screen (FR-16): it follows the address after `#` and runs the search whenever it changes.
// It renders nothing. `pile` is the pile once read (its index, catalogues and regions), for the filters (005). locale: the page's language, for the country names typed words are matched against.

const ON_THE_SERVER: SearchState = { status: "loading-pile" };

export function useOfferPile(locale: string) {
  const [search] = useState(() => createOfferSearch({ locale }));
  const hash = useLocationHash();
  const state = useSyncExternalStore(
    search.subscribe,
    search.getState,
    () => ON_THE_SERVER,
  );
  const pile = useSyncExternalStore(
    search.subscribe,
    search.getPile,
    () => null,
  );

  useEffect(() => {
    void search.run(hash);
  }, [search, hash]);

  const view: OfferView | null = useMemo(
    () =>
      state.status === "done" || (state.status === "searching" && state.result)
        ? viewOf(
            state.result as NonNullable<typeof state.result>,
            search.countryName,
          )
        : null,
    [state, search],
  );

  return { state, view, pile, more: search.more, retry: search.retry };
}
