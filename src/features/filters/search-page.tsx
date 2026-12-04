"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { SlidersHorizontalIcon } from "lucide-react";
import {
  hashOf,
  pushHash,
  readSearchAddress,
  replaceHash,
  useOfferPile,
} from "@/features/offer-pile";
import { decodePlate } from "@/shared/plate/codec";
import { plateFromPasted } from "@/shared/plate/address/pasted-plate";
import { normaliseProfile } from "@/shared/plate/profile";
import { CvDrop, CvLine, useCvReader } from "@/features/cv-reader";
import { HowItWorks, OfferCount } from "@/features/home";
import { Results, UpdateLine } from "@/features/results";
import { useLocationHash } from "@/shared/use-location-hash";
import { Button } from "@/shared/ui/button";
import { DistancePill } from "./bar/distance-pill";
import { SearchBar } from "./bar/search-bar";
import { searchHash, useBar } from "./bar/use-bar";
import type { CodeAnswer } from "./panel/code-row";
import { FilterPanel } from "./panel/filter-panel";
import { useSearchChoices } from "./panel/search-choices";
import { setSections } from "./panel/summaries";
import { useFilters } from "./panel/use-filters";
import { StatusLine } from "./status-line";

// The search page (spec FR-1 to FR-16): the bar, the Filters button and the panel over 004's search, which follows
// the address after `#`. Under the status line, the results (006).

const PANEL_ID = "filters-panel";

export function SearchPage() {
  const locale = useLocale();
  const t = useTranslations("SearchPage");
  const { state, view, pile, retry, more } = useOfferPile(locale);
  const hash = useLocationHash();
  const filters = useFilters(pile, locale);
  // A CV read on this device (007): its ticks go into the panel's choices, searched as any choice.
  const cv = useCvReader(pile, filters);
  const [open, setOpen] = useState(false);
  const [leading, setLeading] = useState<string[]>([]);
  const [unreadable, setUnreadable] = useState(false);

  // The address of the last search asked for (Search, a choice, the distance, or the browser's Back and Forward). Typing
  // replaces the current entry with the words as they come; a Search first gives that entry its search back, then adds
  // its own, so Back always returns to the previous search (FR-2).
  const committed = useRef<string | null>(null);
  useEffect(() => {
    committed.current = window.location.hash;
    const back = () => {
      committed.current = window.location.hash;
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  const commit = (next: string) => {
    replaceHash(next);
    committed.current = next;
  };

  const result =
    state.status === "done" || state.status === "searching"
      ? state.result
      : null;
  const searchChoices = useSearchChoices(
    filters,
    state.status === "done",
    commit,
  );
  const bar = useBar({
    pageOfPile: Boolean(result?.words || result?.newestOnly),
  });

  // From the address to the bar and the panel (FR-16): a link, Back, or a search just made. Choices not searched yet
  // stay as they are; words still being typed stay as typed.
  const { pending, reset } = filters;
  const { typed, setTyped } = bar;
  // The bar follows the address only: the pile arriving later must not put back words the visitor has since typed
  // over (found by e2e: the second search asked for the first's words).
  useEffect(() => {
    const address = readSearchAddress(hash);
    if (typed.trim() !== address.q) setTyped(address.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- typed is read as it is when the address changes
  }, [hash]);
  useEffect(() => {
    const address = readSearchAddress(hash);
    if (!pile || pending) return;
    try {
      reset(
        address.plate
          ? decodePlate(address.plate, pile.ids)
          : normaliseProfile({}),
        address.areas,
      );
    } catch {
      // An unreadable plate: the search says so.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the address is what changes; typed and pending are read as they are then
  }, [hash, pile]);

  const openPanel = (next: boolean) => {
    if (next) setLeading(filters.profile.countries);
    else searchChoices();
    setOpen(next);
  };

  const search = () => {
    bar.cancelTyping();
    setOpen(false);
    const asked = searchHash({
      typed: bar.typed,
      code: filters.code,
      areas: filters.areas,
      hash: window.location.hash,
      ids: pile?.ids ?? null,
    });
    setUnreadable(asked.unreadable);
    if (asked.plateRead) bar.setTyped("");
    filters.settle();
    const before = committed.current;
    if (before !== null && before !== window.location.hash) {
      const { pathname, search: query } = window.location;
      window.history.replaceState(null, "", `${pathname}${query}${before}`);
    }
    committed.current = asked.hash;
    pushHash(asked.hash);
  };

  // A code typed over the panel's: empty clears the filters; one with a town (an older one) is searched at once,
  // which moves the town into the bar; any other ticks the filters it packs.
  const onCode = (typedCode: string): CodeAnswer => {
    if (!typedCode) {
      filters.clear();
      return "cleared";
    }
    const plate = plateFromPasted(typedCode);
    if (!plate || !pile) return "unreadable";
    try {
      const profile = decodePlate(plate, pile.ids);
      if (profile.place) {
        commit(hashOf({ p: plate }));
        return "read";
      }
      filters.reset(profile, []);
      filters.choose({});
      return "read";
    } catch {
      return "unreadable";
    }
  };

  const setCount = setSections(filters.profile).size;
  const address = readSearchAddress(hash);
  // The first page (008): nothing asked. An address with no plate, words, `all` or areas asks nothing whatever the
  // search is doing, so the server's HTML (which never sees the hash) and every render while the pile loads draw it
  // without a blink (found by e2e: keyed on the pile, it went away for a render as the pile arrived); a plate that
  // names no filter asks nothing too, once 004's search has read it.
  const asksNothing =
    !address.plate && !address.q && !address.all && !address.areas.length;
  const firstPage = asksNothing || state.status === "nothing-asked";
  const pileFailed =
    state.status === "error" || state.status === "not-published";

  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-4 px-4 py-6 md:px-6 md:py-10">
      <CvDrop reader={cv} />
      <h1 className="font-wide text-2xl font-semibold stretch-display md:text-4xl">
        {t("title")}
      </h1>
      {firstPage && (
        <OfferCount
          offers={pile ? pile.index.counts.offers : null}
          failed={pileFailed}
        />
      )}
      <SearchBar
        typed={bar.typed}
        onType={bar.type}
        onSearch={search}
        unreadable={unreadable}
      >
        {result && result.reading.towns.length > 0 && (
          <DistancePill
            km={address.r}
            onChange={(km) => {
              const parts = new URLSearchParams(
                window.location.hash.replace(/^#/, ""),
              );
              if (km === 100) parts.delete("r");
              else parts.set("r", String(km));
              commit(`#${parts}`);
            }}
          />
        )}
        <Button
          type="button"
          variant="outline"
          className="h-11 gap-2 px-4"
          aria-expanded={open}
          aria-controls={PANEL_ID}
          onClick={() => openPanel(!open)}
        >
          <SlidersHorizontalIcon aria-hidden="true" />
          {setCount ? t("filtersSet", { count: setCount }) : t("filters")}
        </Button>
      </SearchBar>
      {!open && cv.state.status !== "idle" && (
        <CvLine reader={cv} pile={pile} />
      )}
      {open && pile && (
        <FilterPanel
          id={PANEL_ID}
          filters={filters}
          pile={pile}
          locale={locale}
          leading={leading}
          onCode={onCode}
          cv={cv}
        />
      )}
      {firstPage && !open && <HowItWorks />}
      <StatusLine state={state} view={view} onRetry={retry} />
      <Results
        state={state}
        view={view}
        pile={pile}
        more={more}
        locale={locale}
      />
      {firstPage && pile && <UpdateLine index={pile.index} locale={locale} />}
    </div>
  );
}
