"use client";

import { useEffect, useRef, useState } from "react";
import { hashOf, readSearchAddress, replaceHash } from "@/features/offer-pile";
import type { CatalogueIds } from "@/shared/plate/catalogue-ids";
import { decodePlate } from "@/shared/plate/codec";
import { plateFromPasted } from "@/shared/plate/address/pasted-plate";

// The search bar (spec FR-2, FR-3; the legacy's SearchPage): the words typed go into the address's `q`; Search runs
// the search with the words and the filters set, adding a history entry; a code pasted in the bar loads its filters.

export const PAUSE_MS = 400;

// What looks like a code but does not read is said: one long word with a figure and a capital, which words typed in a
// bar seldom are.
export const looksLikeCode = (text: string) =>
  /^[A-Za-z0-9_-]{8,}$/.test(text) && /\d/.test(text) && /[A-Z]/.test(text);

// The address a Search asks for: a plate pasted (it loads its filters, the bar emptied), else the words with the
// panel's code and regions; with nothing typed and nothing set, the newest offers.
export function searchHash({
  typed,
  code,
  areas,
  hash,
  ids,
}: {
  typed: string;
  code: string;
  areas: readonly string[];
  hash: string;
  ids: CatalogueIds | null;
}): { hash: string; unreadable: boolean; plateRead: boolean } {
  const address = readSearchAddress(hash);
  const kept = {
    r: address.r !== 100 ? String(address.r) : "",
    dbg: address.dbg ? "1" : "",
  };
  // A pasted plate is known by its checksum (003); a broken one is not a plate, but may still look like one. Before
  // the pile is in there are no catalogue ids to read it with: the checksum is enough, and the search says so if it
  // then cannot be read.
  const pasted = plateFromPasted(typed);
  if (pasted) {
    try {
      if (ids) decodePlate(pasted, ids);
      return {
        hash: hashOf({ p: pasted, ...kept }),
        unreadable: false,
        plateRead: true,
      };
    } catch {
      // read as words below
    }
  }
  const unreadable = looksLikeCode(typed.trim().replace(/^#?p=/, ""));
  const q = typed.trim();
  return {
    hash: hashOf({
      p: code,
      q,
      a: areas.join(","),
      all: !code && !q ? "1" : "",
      ...kept,
    }),
    unreadable,
    plateRead: false,
  };
}

// The words as typed, and their writing: at once over a list the words narrow, after a pause over a list that is a page
// of the whole pile (words alone, or the newest), where each new word is a new search.
export function useBar({
  pageOfPile,
  write = replaceHash,
}: {
  pageOfPile: boolean;
  write?: (hash: string) => void;
}) {
  const [typed, setTyped] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const writeWords = (value: string) => {
    const hash = window.location.hash;
    const address = readSearchAddress(hash);
    if (address.q === value.trim()) return;
    const parts = new URLSearchParams(hash.replace(/^#/, ""));
    if (value.trim()) parts.set("q", value.trim());
    else parts.delete("q");
    const next = parts.toString();
    write(next ? `#${next}` : "");
  };

  const type = (value: string) => {
    setTyped(value);
    clearTimeout(timer.current);
    if (pageOfPile)
      timer.current = setTimeout(() => writeWords(value), PAUSE_MS);
    else writeWords(value);
  };

  return {
    typed,
    setTyped,
    type,
    cancelTyping: () => clearTimeout(timer.current),
  };
}
