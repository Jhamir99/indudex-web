# Tasks: Results

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency and have a verifiable "Done when". Every task ends with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` green, run with `&&` and no pipe; tasks with a screen also `pnpm test:e2e`.

**Depends:** `004-offer-pile` and `005-filters` (done).

## Part A — Words and memory

- [x] **T001 — The card's words** · FR: FR-3, FR-4, FR-5, FR-12 · Depends: —
      Done when: `words/card-words.ts` gives the title for a locale, the town line (the legacy's `townWithCountry` and campaign cases), the pay ("€30,000–34,000 a year", one figure, "up to"), the contract and working-time texts (the legacy's `contract.ts` cases), the years and the age (fixed clock); `messages/{en,es,ca}.json` gain the `Results` namespace (from the legacy's translations where they exist); tests in the three languages over the legacy's cases and real offers; whether the country's name is shared with 005 (moved to `src/shared/`) or the results' own is decided and noted here.
      2026-12-03: done. `words/card-words.ts`: `titleOf`, `untranslated`, `townWithCountry`, `townLine` (a campaign's nearest town, through 004's `distanceKm`, now exported), `payText` (Intl currency and range, grouping always as the legacy), `contractText`, `hoursText`, `ageText`, `dayText`; `messages` gained `Results` (48 keys; the legacy's Spanish and Catalan for all but "Viewed", "Open … in Google Maps" and "Offers updated …"). The call on country names: shared. 005's `labels.ts` moved to `src/shared/labels.ts` (with its test), and `labelOf` now falls back from Catalan to Spanish before English, as the legacy did (005's sections had gone straight to English). Tests through next-intl's `createTranslator` over the real messages in the three languages, with the legacy's contract and pay cases.
- [x] **T002 — The reasons in words** · FR: FR-9, FR-12 · Depends: T001
      Done when: `words/reasons.ts` turns each of 004's reason codes and its values into a message ("requires German", "more than 25 km from Vigo", "the title has the blocked word «senior»"); a test proves every code of 004's `Stop` has its words in the three languages; the stages' names ("left out by country", …) likewise.
      2026-12-03: done. `words/reasons.ts`: `REASON_KEYS` and `STAGE_KEYS` typed by 004's `Stop` and stages (a code without words does not compile), `reasonText` wording each code's values (a country's name, places joined by "or", languages by "and", the pay in euros). New namespaces `Reasons` (23 keys) and `Stages` (13): the legacy's Spanish and Catalan, and new translations for Argus's three title explanations, which the legacy showed in English on every page. A test checks every key in the three files.
- [x] **T003 — What the visitor opened** · FR: FR-8 · Depends: —
      Done when: `marks/marks.ts` ports the legacy's `memory.ts` (keys `indudex:seen` and `indudex:opened`, 3,000 for 90 days, 50 for the tab), every storage call guarded; `marks/use-marks.ts` reads them after hydration only; tests: marking, reading back after a reload of the module, expiry at 90 days, the old marks without a day counted from today, a throwing storage keeping marks for the page, nothing marked on the server's render.

      2026-12-03: done. `marks/marks.ts` (`isSeen`, `markSeen`, `isOpened`, `keepOpened`, `subscribeToMarks`; the legacy's keys `indudex:seen` as `[id, day]` pairs, 3,000 for 90 days, and `indudex:opened`, 50; every storage call guarded) and `marks/use-marks.ts` (`useSeen`, `useOpened` through `useSyncExternalStore`, nothing marked on the server). Tests: the key and its pairs, a reload, 90 days, an old mark without a day, the 3,000 and the 50, a storage that throws, the server's render and a mark followed.

## Part B — The card

- [x] **T004 — Title, meta line and tags** · FR: FR-3, FR-4, FR-5 · Depends: T001
      Done when: `card/title.tsx` (the link at the source, new tab, `noopener noreferrer`; Show original / Show translation; Untranslated and its reason), `card/meta-line.tsx` (employer as text; the town to Google Maps when the offer has a position, else text; the age), `card/tags.tsx` (the source credited, "via agency site", Adzuna's "Jobs by Adzuna" linked per country; pay, mode, contract, time, years); component tests in Spanish on real offers.
      2026-12-03: done. `card/title.tsx` (`Title`, `sourceAddress`: only an http(s) address is a link; a click or a middle-button click marks the offer seen), `card/meta-line.tsx` (`MetaLine`: the employer as text, the town to `https://www.google.com/maps/search/?api=1&query=<lat>,<lon>` when the offer has a position and is not a campaign, named "Open … in Google Maps"; the age), `card/tags.tsx` (`SourceTag`, `Tags`), `card/use-words.ts`. The feature's test helpers: `test-render.tsx` (as 005's) and `test-offers.ts` (004's fixtures read from disk). Tests in Spanish: the link and its rel, the seen mark, Show original, Untranslated, no link for a `mailto:`, the Maps link, Adzuna per country, "vía la web de la agencia", each fact's tag. Spanish says two days ago "anteayer", as the legacy did.
- [x] **T005 — Details and Share** · FR: FR-6, FR-7 · Depends: T004
      Done when: `card/details.tsx` and `card/use-details.ts` (a disclosure with the rows of tools, languages, degree, towns, closing day; the card's own click, not on links or controls, not ending a selection, not the second of a double click); `card/share-button.tsx` (the share menu, else the copy with its tick and note, a refusal said); `card/offer-card.tsx` assembling the card, drawn as seen from T003's marks, an offer with no address having no link and no Share; component tests with `navigator.share` and the clipboard mocked.

      2026-12-03: done. `card/details.tsx` (`hasDetails`, `useDetailRows`, `DetailsButton`, `DetailRows` with Lucide's icons), `card/use-details.ts` (Details, or a click on the card not on a link or control, not ending a selection, not a double click's second; the open state remembered for the tab), `card/share-button.tsx`, `card/offer-card.tsx` (`OfferCard`: drawn as viewed with a "Viewed" word beside the tags, not by colour alone). The tools' names: the legacy's `app/lib/tools.ts` copied whole into `words/tools.ts` (405 lines, the processor's `tk` ids), with a note to keep it in step with the processor's copy. Tests in Spanish: details by button and by card, not by its link; rows (languages, degree, tools, closing day); no Details without facts; an open card remembered; Share through the menu, through copy, refused; no Share without an address; the viewed mark.

## Part C — The list and the page

- [ ] **T006 — The list** · FR: FR-1, FR-2 · Depends: T005
      Done when: `list/offer-list.tsx` and `list/use-show-more.ts`: the employers' offers, then "Via intermediaries (N)" and theirs; 40, then 40 more, the count kept for the same search and reset for a new one; the button pressing itself near the view (a mocked `IntersectionObserver`); a words-only result asking `more()` once per press and never while a page loads; tests.
- [ ] **T007 — No results, dbg and the update line** · FR: FR-9, FR-10 · Depends: T002, T006
      Done when: `empty/empty-state.tsx` (0 of N, the stages that left some out with their counts, how to loosen), `empty/dropped-box.tsx` (with `dbg`, the first 300 with their stage and reason), `update-line.tsx` (updated N ago from `generated_at`, every offer links to its source, the warning when `crawled_at` is more than two days old); `results.tsx` choosing list or empty state; tests with a fixed clock.
- [ ] **T008 — On the search page** · FR: FR-1, FR-11 · Depends: T007
      Done when: `results/index.ts` exports `Results` and `OfferCard`; 005's `search-page.tsx` renders `Results` under its status line; anything `Results` needs from 004 is exported by `offer-pile/index.ts`; the page's test shows a search's cards under the count.
- [ ] **T009 — End to end** · FR: FR-1 to FR-12 · Depends: T008
      Done when: `e2e/results.spec.ts` passes on mobile, tablet and desktop: cards and tags, Show more by scrolling, details by the button and by a click on the card, Share's copy (Chromium), a followed title viewed after a reload, zero results' stages, `dbg`'s box, the update line, `/es` and `/cat`, no horizontal scroll at 360 px; axe with a card's details open, light and dark.

## Part D — Close

- [ ] **T010 — Close** · FR: all · Depends: T009
      Done when: `CLAUDE.md`, `MEMORY.md` (with the note for 009's privacy page) and `features/README.md` (done) are updated; every check, e2e included, green.
