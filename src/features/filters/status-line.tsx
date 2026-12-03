"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { OfferView, SearchState } from "@/features/offer-pile";
import { Button } from "@/shared/ui/button";

// Numbers grouped as the legacy wrote them: 1.234 in Spanish too, which Intl leaves as 1234 by default.
const GROUPED = { useGrouping: "always" } as const;

// What the search is doing, under the bar (spec FR-1), until 006 draws the results: the pile's parts loading, how many
// offers match, or why there is nothing to show.
export function StatusLine({
  state,
  view,
  onRetry,
}: {
  state: SearchState;
  view: OfferView | null;
  onRetry: () => void;
}) {
  const t = useTranslations("SearchPage");
  const format = useFormatter();
  const line = (() => {
    switch (state.status) {
      case "loading-pile":
      case "nothing-asked":
        return "";
      case "not-published":
        return t("notPublished");
      case "error":
        return t("failed", {
          error:
            state.error instanceof Error
              ? state.error.message
              : String(state.error),
        });
      case "unreadable-plate":
        return t("unreadable");
      case "searching":
        return state.progress.done
          ? t("loadingDone", {
              done: state.progress.done,
              total: state.progress.total,
            })
          : state.result?.words
            ? t("searchingAll", {
                count: format.number(
                  state.result.words.numbers.length,
                  GROUPED,
                ),
              })
            : t("loadingParts", { total: state.progress.total });
      case "done": {
        const count = state.result.words
          ? state.result.words.numbers.length - state.result.words.expired
          : (view?.offers.length ?? 0) + (view?.via.length ?? 0);
        const failed = state.result.failed.length
          ? ` ${t("partsFailed", { count: state.result.failed.length })}`
          : "";
        if (!count) return t("noMatch") + failed;
        return (
          (state.result.newestOnly
            ? t("newest", { count })
            : t("matches", { count })) + failed
        );
      }
    }
  })();
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-3">
      <p role="status" className="text-sm text-muted-foreground">
        {line}
      </p>
      {state.status === "error" && (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 md:min-h-9"
          onClick={onRetry}
        >
          {t("tryAgain")}
        </Button>
      )}
    </div>
  );
}
