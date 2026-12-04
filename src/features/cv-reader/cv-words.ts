"use client";

import { useLocale, useTranslations } from "next-intl";
import type { LoadedPile } from "@/features/offer-pile";
import { labelOf, languageName } from "@/shared/labels";
import type { CvState, Lists } from "./use-cv-reader";

// The line a reading leaves (spec FR-10, FR-11, FR-12): what was ticked, in the page's language (the families by
// their group, as the legacy's summary wrote them: "engineers: Mechanical, Naval"), or why nothing was.

export function useCvLine(state: CvState, pile: LoadedPile | null): string {
  const t = useTranslations("CvReader");
  const locale = useLocale();
  const found = (lists: Lists) => {
    const catalogues = pile?.catalogues;
    const groups = new Map<string, string[]>();
    for (const id of lists.families) {
      const family = catalogues?.families.families.find(
        (entry) => entry.id === id,
      );
      const group = family?.group ?? "";
      groups.set(group, [
        ...(groups.get(group) ?? []),
        family ? labelOf(family, locale) : id,
      ]);
    }
    const said = [...groups].map(([id, names]) => {
      const group = catalogues?.families.groups.find(
        (entry) => entry.id === id,
      );
      return t("group", {
        name: group ? labelOf(group, locale) : id,
        list: names.join(", "),
      });
    });
    if (lists.degrees.length)
      said.push(
        t("degrees", {
          list: lists.degrees
            .map((id) => {
              const degree = catalogues?.degrees.degrees.find(
                (entry) => entry.id === id,
              );
              return degree ? labelOf(degree, locale) : id;
            })
            .join(", "),
        }),
      );
    if (lists.languages.length)
      said.push(
        t("languages", {
          list: lists.languages
            .map((code) => languageName(code, locale))
            .join(", "),
        }),
      );
    return said.join(" · ");
  };

  switch (state.status) {
    case "idle":
      return t("hint");
    case "reading":
      return t("reading", { name: state.name });
    case "ticked":
      return t("ticked", { found: found(state.found) });
    case "failed":
      return t(state.problem);
    default:
      return t(state.status);
  }
}
