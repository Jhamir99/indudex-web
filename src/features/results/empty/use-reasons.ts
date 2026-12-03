"use client";

import { useTranslations } from "next-intl";
import type { LoadedPile, Stop } from "@/features/offer-pile";
import { countryName, labelOf, languageName } from "@/shared/labels";
import { reasonText } from "../words/reasons";

// A reason in the page's words, and a stage's name (spec FR-9).
export function useReasons(
  locale: string,
  degrees: LoadedPile["catalogues"]["degrees"],
) {
  const reasons = useTranslations("Reasons");
  const stages = useTranslations("Stages");
  const r = (key: string, values?: Record<string, string | number>) =>
    reasons(key as Parameters<typeof reasons>[0], values);
  const names = {
    locale,
    or: reasons("orJoin"),
    and: reasons("andJoin"),
    country: (cc: string) => countryName(cc, locale),
    degree: (id: string) => {
      const entry = degrees.degrees.find((degree) => degree.id === id);
      return entry ? labelOf(entry, locale) : id;
    },
    language: (code: string) => languageName(code, locale),
  };
  return {
    reason: (stop: Stop) => reasonText(stop, r, names),
    stage: (stage: string) => stages(stage as Parameters<typeof stages>[0]),
  };
}
