"use client";

import type { LoadedPile, OfferView, SearchState } from "@/features/offer-pile";
import { DroppedBox } from "./empty/dropped-box";
import { EmptyState } from "./empty/empty-state";
import { OfferList } from "./list/offer-list";
import { UpdateLine } from "./update-line";

// The results under the search page's status line (spec FR-1, FR-9, FR-10): the list, or why nothing matched; with
// `dbg`, why each offer was left out; and when the offers were updated.
export function Results({
  state,
  view,
  pile,
  more,
  locale,
}: {
  state: SearchState;
  view: OfferView | null;
  pile: LoadedPile | null;
  more: () => Promise<void>;
  locale: string;
}) {
  const result =
    state.status === "done" || state.status === "searching"
      ? state.result
      : null;
  if (!result || !view || !pile) return null;
  const loading = state.status === "searching";
  const found =
    view.offers.length +
    view.via.length +
    (result.words ? result.words.numbers.length : 0);
  return (
    <div className="flex flex-col gap-4">
      {found === 0 && !loading ? (
        <EmptyState
          total={result.words ? pile.index.counts.offers : result.judged}
          stages={{ ...result.stages, ...view.left }}
          locale={locale}
          degrees={pile.catalogues.degrees}
        />
      ) : (
        <OfferList
          result={result}
          view={view}
          loading={loading}
          more={more}
          pile={pile}
          locale={locale}
        />
      )}
      {result.dropped.length > 0 && (
        <DroppedBox
          dropped={result.dropped}
          locale={locale}
          degrees={pile.catalogues.degrees}
        />
      )}
      <UpdateLine index={pile.index} locale={locale} />
    </div>
  );
}
