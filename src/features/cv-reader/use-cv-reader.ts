"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LoadedPile } from "@/features/offer-pile";
import type { Profile } from "@/shared/plate/profile";
import { CvFileError, fileText, MIN_CHARACTERS } from "./read/file-text";
import { defaultSuggest, type Suggest } from "./read/suggest";

// A CV read on this device and turned into ticks (spec FR-4, FR-9 to FR-11): its text, then what it suggests with the
// version's job titles (downloaded the first time a CV is read; read in a Web Worker, read/suggest.ts), added to the panel's ticks through the filters'
// `choose`, so 005 searches it as any choice. Undo puts the three lists back while they are still what the reading
// left. Nothing of the file or its text is kept: only the ticks.

export type Lists = Pick<Profile, "families" | "degrees" | "languages">;

export type CvState =
  | { status: "idle" }
  | { status: "reading"; name: string }
  | { status: "ticked"; found: Lists; before: Lists; after: Lists }
  | { status: "none" }
  | { status: "empty" }
  | { status: "undone" }
  | {
      status: "failed";
      problem: "type" | "size" | "protected" | "damaged" | "failed";
    };

// What the reader needs of 005's filters.
export interface CvFilters {
  profile: Profile;
  choose: (next: (now: Profile) => Partial<Profile>) => void;
}

const listsOf = (profile: Lists): Lists => ({
  families: profile.families,
  degrees: profile.degrees,
  languages: profile.languages,
});
const union = (now: readonly string[], found: readonly string[]) => [
  ...new Set([...now, ...found]),
];
const sameLists = (a: Lists, b: Lists) =>
  (["families", "degrees", "languages"] as const).every(
    (key) =>
      a[key].length === b[key].length &&
      a[key].every((id) => b[key].includes(id)),
  );

export function useCvReader(
  pile: LoadedPile | null,
  filters: CvFilters,
  suggest: Suggest = defaultSuggest,
) {
  const [state, setState] = useState<CvState>({ status: "idle" });
  // The filters as last drawn, for a reading that ends after the visitor ticked more.
  const latest = useRef(filters);
  useEffect(() => {
    latest.current = filters;
  });
  // Only the last file chosen is applied.
  const turn = useRef(0);

  const read = useCallback(
    async (file: File) => {
      if (!pile) return;
      const mine = ++turn.current;
      const settle = (next: CvState) => {
        if (turn.current === mine) setState(next);
      };
      settle({ status: "reading", name: file.name });
      try {
        const text = await fileText(file);
        if (text.trim().length < MIN_CHARACTERS)
          return settle({ status: "empty" });
        const found = await suggest(text, pile);
        if (turn.current !== mine) return;
        if (
          !found.families.length &&
          !found.degrees.length &&
          !found.languages.length
        )
          return settle({ status: "none" });
        const before = listsOf(latest.current.profile);
        const after: Lists = {
          families: union(before.families, found.families),
          degrees: union(before.degrees, found.degrees),
          languages: union(before.languages, found.languages),
        };
        latest.current.choose(() => after);
        settle({
          status: "ticked",
          found: {
            families: found.families,
            degrees: found.degrees,
            languages: found.languages,
          },
          before,
          after,
        });
      } catch (error) {
        settle({
          status: "failed",
          problem: error instanceof CvFileError ? error.problem : "failed",
        });
      }
    },
    [pile, suggest],
  );

  // Undo while the ticks are still what the reading left (spec FR-10).
  const canUndo =
    state.status === "ticked" && sameLists(filters.profile, state.after);
  const undo = useCallback(() => {
    if (state.status !== "ticked") return;
    const { before } = state;
    latest.current.choose(() => before);
    turn.current++;
    setState({ status: "undone" });
  }, [state]);

  return { state, read, canUndo, undo, ready: Boolean(pile) };
}
export type CvReader = ReturnType<typeof useCvReader>;
