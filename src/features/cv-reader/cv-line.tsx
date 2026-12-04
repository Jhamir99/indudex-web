"use client";

import { useTranslations } from "next-intl";
import type { LoadedPile } from "@/features/offer-pile";
import { Button } from "@/shared/ui/button";
import { useCvLine } from "./cv-words";
import type { CvReader } from "./use-cv-reader";

// What the reading did, said to screen readers as it changes (spec FR-10, FR-11), with Undo while it applies.
export function CvLine({
  reader,
  pile,
}: {
  reader: CvReader;
  pile: LoadedPile | null;
}) {
  const t = useTranslations("CvReader");
  const said = useCvLine(reader.state, pile);
  return (
    <p
      role="status"
      className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground"
      data-state={reader.state.status}
    >
      <span>{said}</span>
      {reader.canUndo && (
        <Button
          type="button"
          variant="link"
          className="h-auto min-h-11 px-0 md:min-h-0"
          onClick={reader.undo}
        >
          {t("undo")}
        </Button>
      )}
    </p>
  );
}
