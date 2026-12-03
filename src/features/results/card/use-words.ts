"use client";

import { useTranslations } from "next-intl";
import type { Translate } from "../words/card-words";

// The `Results` messages as the card's words take them.
export function useResultsWords(): Translate {
  const t = useTranslations("Results");
  return (key, values) => t(key as Parameters<typeof t>[0], values);
}
