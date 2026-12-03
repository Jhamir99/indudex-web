"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/shared/ui/input";

// Words typed in a box, separated by commas (spec FR-10): taken when the box is left or Enter is pressed, said back as
// typed; the plate keeps at most 8, each cut at 24 bytes (normaliseProfile).
export const wordsIn = (typed: string): string[] =>
  typed
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);

export function WordsBox({
  label,
  text,
  onText,
  onWords,
}: {
  label: string;
  text: string;
  onText: (text: string) => void;
  onWords: (words: string[]) => void;
}) {
  const t = useTranslations("Filters");
  return (
    <Input
      type="text"
      value={text}
      aria-label={label}
      placeholder={t("wordsHint")}
      className="h-11 md:h-9"
      onChange={(event) => onText(event.currentTarget.value)}
      onBlur={(event) => onWords(wordsIn(event.currentTarget.value))}
      onKeyDown={(event) => {
        if (event.key === "Enter") onWords(wordsIn(event.currentTarget.value));
      }}
    />
  );
}
