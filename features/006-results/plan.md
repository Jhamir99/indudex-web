# Plan: Results

Implements `spec.md` (FR-1 to FR-12). Status: approved (2026-12-03). A port of the legacy's results (`web/app/features/search/results/*`, `web/app/hooks/useAutoMore.ts`, `web/app/lib/memory.ts`, `app/lib/{contract,i18n}.ts`'s card words, `view.ts`'s stages at `26dba50`) onto `004-offer-pile`'s view and `005-filters`' search page, in this repo's UI (shadcn/ui on Base UI, Tailwind v4, the legacy's look on the site's tokens).

## 1. Constitution and spec check

- Only the spec's behaviour: no employer link (010), no first-page list (008), no privacy page (009).
- Logic tested with Vitest and Testing Library first (the legacy's cases where it has them), the page with Playwright on three sizes with axe in light and dark.

## 2. Where it goes

- A new feature, `src/features/results/`. Its `index.ts` exports `Results` (the whole area under the status line) and `OfferCard` (which `008` will reuse).
- `005`'s `search-page.tsx` renders `<Results state view pile more locale />` under its `StatusLine` (a feature may import another's `index.ts`, decided 2026-12-02). Nothing else of 005 changes.
- What it reads of `004`, all through `@/features/offer-pile`: `SearchState`, `OfferView`, `Offer`, `LoadedPile` (the index's `sources` for the source tags, `generated_at` and `crawled_at` for the update line), `Stage`/`Stop` (the reasons), `more()`. If a type it needs is not exported yet, `offer-pile/index.ts` gains it in the same task.

## 3. Layout

```
src/features/results/
  index.ts                  # Results, OfferCard
  results.tsx               # the list or the empty state, the dbg box, the update line (FR-1, FR-9, FR-10)
  list/
    offer-list.tsx          # the cards, the intermediaries' line, Show more (FR-1, FR-2)
    use-show-more.ts        # forty at a time, kept for the same search; pressing itself near the view (IntersectionObserver)
  card/
    offer-card.tsx          # the card (FR-3 to FR-8)
    title.tsx               # the title in the page's language, Show original, Untranslated (FR-3)
    meta-line.tsx           # employer, town (Maps), age (FR-4)
    tags.tsx                # source, pay, work mode, contract, working time, years (FR-5)
    details.tsx             # the Details disclosure and its rows; use-details.ts: a click on the card (FR-6)
    share-button.tsx        # share menu, or copy (FR-7)
  words/
    card-words.ts           # pure: the title for a locale, the town line, pay, contract, hours, years, age (legacy cases)
    reasons.ts              # each of 004's reason codes to its message key and values (FR-9)
  marks/
    marks.ts                # seen (localStorage) and opened (sessionStorage), the legacy's keys and limits (FR-8)
    use-marks.ts            # read only after hydration (useSyncExternalStore with a server snapshot of nothing)
  empty/
    empty-state.tsx         # 0 of N, each stage's count, how to loosen (FR-9)
    dropped-box.tsx         # with dbg: the first 300 left out, with their reasons (FR-9)
  update-line.tsx           # when the offers were updated; the warning past two days (FR-10)
e2e/results.spec.ts
```

Folders stay under 12 files with their tests.

## 4. Words and formats

- **Messages:** a `Results` namespace in `messages/{en,es,ca}.json`, English first, the legacy's own Spanish and Catalan where its `app/lib/{es,ca}.ts` have the line (looked up by their English, as in 005), ICU plurals for counts. One key per reason code of 004's `Stop` union (a test lists the union's codes from 004's judge tests' verdicts and checks each has its message in the three files).
- **Formats:** `Intl.NumberFormat` (pay: currency from the offer, `maximumFractionDigits: 0`), `Intl.RelativeTimeFormat` (age, update line: "3 days ago", "yesterday"), `Intl.DateTimeFormat` (closing day), all in the page's locale; the pay's period ("a year", "a month", "an hour" …) from messages.
- **Titles:** the field of the page's language (`te`, `ts`, `tc`), else `t`.
- **Town line:** the legacy's `townWithCountry` and campaign rule, ported with its cases; the country's name from `Intl.DisplayNames` (005's `countryName` is 005's: the results have their own small helper, or both use one moved to `src/shared/` if it is the same code; decided in T001 by what the two need).

## 5. Behaviour

- **Show more (FR-2):** `use-show-more.ts` keeps how many are shown, keyed by the search (`result.key`): a new key starts at 40, the same key keeps its count while first looks redraw. An `IntersectionObserver` on the button (root margin of one viewport) presses it; for a words-only result it calls `more()` and is disabled while `state.status === "searching"`.
- **The card's click (FR-6):** the legacy's `useDetails`: a click on the card that is not on a link or a control and does not end a text selection (`window.getSelection()` empty) toggles the details; the second click of a double click does nothing.
- **Marks (FR-8):** `marks.ts` ports `memory.ts` (keys `indudex:seen` with `[id, day]` pairs, 3,000, 90 days; `indudex:opened`, 50); every storage call in `try`; `use-marks.ts` subscribes through `useSyncExternalStore` (server snapshot: nothing marked), so nothing differs between the server's HTML and the first client render. A title link's `click` and `auxclick` (middle button) mark the offer seen.
- **Share (FR-7):** `navigator.share` when present (an abort by the visitor is not an error); else `navigator.clipboard.writeText`, the icon a tick for 2 s, the note in a `role="status"`.

## 6. Test strategy

- **Unit:** `card-words.ts` with the legacy's cases (town lines, contract and hours texts) and real offers from 004's fixtures (read from disk, as 005's tests do); `reasons.ts` for every code; `marks.ts` with storage mocked and throwing; `use-show-more.ts` with a mocked `IntersectionObserver`; each component with Testing Library in Spanish (a mocked `navigator.share` and clipboard).
- **e2e (`e2e/results.spec.ts`):** the API answered from 004's fixtures as in 005's spec; per size: a search's cards and tags; Show more by scrolling; a card's details by Details and by a click on the card; Share's copy (Chromium); a title's link marks the card viewed after a reload; zero results with their stages; `dbg`'s box; the update line; `/es` and `/cat`; axe with a card's details open, light and dark.

## 7. Documentation updates

- `CLAUDE.md` (the results' layout, the marks' keys), `MEMORY.md`, `features/README.md`; a note for `009` in `MEMORY.md`: the privacy page must say what the marks keep and offer to forget them.

## 8. Decisions

- 2026-12-03 (owner): the town opens Maps, the employer waits for 010; "Show original" and "Untranslated" kept; the update line always, the warning past two days.
- Plan: `Results` is a feature of its own that 005's page renders. Why: the outline's feature, its own folder, and 008 reuses its card.
- Plan: the legacy's storage keys and limits. Why: marks made on indudex.com keep working when the new site takes its place.
