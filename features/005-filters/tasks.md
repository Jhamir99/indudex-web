# Tasks: Filters

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency and have a verifiable "Done when". Every task ends with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` green, run without a pipe; tasks with a screen also `pnpm test:e2e`.

**Depends:** `004-offer-pile` (done).

## Part A — Ground

- [x] **T001 — Features talk through their index** · FR: — · Depends: —
      Done when: `eslint.config.mjs` lets a feature import another feature's `index.ts` and still refuses any other file of it (a fixture-free check: `eslint` run on two throwaway files in the scratchpad, one importing `@/features/offer-pile` and one `@/features/offer-pile/judge/judge`, recorded here); `AGENTS.md` ("Features") says so. A commit of its own.
      2026-12-02: done. Each feature's zone excepts its own folder and every other feature's `index.ts`. Checked with three throwaway files in `src/features/site-shell/` (removed after): `@/features/offer-pile` passes; `@/features/offer-pile/judge/judge` and `../offer-pile/judge/judge` are refused with the rule's message.
- [x] **T002 — What 004 gives the page** · FR: FR-1, FR-4, FR-6, FR-7 · Depends: T001
      Done when: `readPile` also reads `regions.json` (a failure gives empty regions); `useOfferPile` returns `pile`; `offer-pile/index.ts` exports `readSearchAddress`, `hashOf`, `RADIUS`, `DISTANCES`, `replaceHash`, a new `pushHash` (one history entry, `hashchange` fired), and the types `LoadedPile`, `Regions`, `Catalogues`; tests for `pushHash` and the regions' failure; 004's tests pass.
      2026-12-02: done. `readPile` reads `regions.json` beside the catalogues (a failure gives `{ v: 1, regions: {}, provinces: {} }`); the engine keeps the pile once read and tells its listeners (`getPile`), and `useOfferPile` returns it as `pile`. `pushHash` beside `replaceHash`: a new hash adds one history entry, the same hash again only fires `hashchange`. `offer-pile/index.ts` exports the address helpers and the types `LoadedPile`, `Catalogues`, `Regions`, `SearchAddress`. The tests' mocks serve `regions.json`; new tests for the regions (read, and failing), `pushHash` and the hook's `pile`. 527 tests.
- [x] **T003 — UI pieces and copy** · FR: FR-17 · Depends: —
      Done when: `checkbox`, `input`, `collapsible`, `toggle-group` and `label` are in `src/shared/ui/` (shadcn, `base-nova`), on the site's tokens, light and dark; `messages/{en,es,ca}.json` hold the `SearchPage` and `Filters` namespaces with every word of plan §5 (from the legacy's translations where they exist); `labels.ts` gives a catalogue entry's label in a locale (English fallback), tested.

      2026-12-02: done. `pnpm dlx shadcn@latest add checkbox input collapsible toggle-group label` wrote six files into `src/shared/ui/` (`toggle-group` brings `toggle`), on Base UI, `cn` and the site's tokens, unchanged. `messages/{en,es,ca}.json` gained `SearchPage` (17 keys) and `Filters` (44 keys): 61 of the legacy's own lines with its Spanish and Catalan (looked up in its `app/lib/{es,ca}.ts` by their English), counts as ICU plurals, and a few new lines (no offer matches, the salary's unit, the years). The levels' names come from the seniority catalogue (`Any level`, `Junior`, `Mid-level`, `Senior` with es and ca), languages' and countries' from the browser (`Intl.DisplayNames`). `labels.ts`: `labelOf`, `languageName`, `countryName`, tested.

## Part B — The panel's logic

- [x] **T004 — The panel's state** · FR: FR-15, FR-16 · Depends: T002
      Done when: `use-filters.ts` ports the legacy's `useFilters` (choose, a family's specialties dropped with it, reset from an address, clear, pending, the code) and `summaries.ts` says each section's set values and the Filters count; tests with Testing Library over the real catalogues.
      2026-12-02: done. `panel/use-filters.ts` (`useFilters(pile, locale)`: choose, reset, clear, settle, pending, the code; the area actions `tickCountry`, `tickArea`, `tickAllAreas`, `tickAllProvinces`, `pickArea`) and `panel/summaries.ts` (`setSections`, `listed`, `summaries`). Taken from T005 to make it: `places/area-lists.ts`, the legacy's `areas`, `area-lists` and `area-names` rules as pure functions that return new ticks (the legacy changed its sets in place), with the legacy's `test/areas.test.mjs` cases ported and the real `regions.json` (Catalonia alone `ES51`, Girona alone `ES512`, Catalan names on Catalan pages). The tests read 004's fixtures from disk through `test-pile.ts`, since importing another feature's files is refused.
- [x] **T005 — Places** · FR: FR-6 · Depends: T003, T004
      Done when: (`area-lists.ts` came with T004) `places-section.tsx` lists the countries with offers by name in the locale, the ticked first, Remote, the regions unfolded, the search box ticking a found area's country; component tests.
      2026-12-02: done. `places/places-section.tsx`: the countries of the index's counts (not `xx`, `zz`) and any the plate names, by the browser's name in the locale, the ones ticked when the panel opened first; Remote; "Regions of …" unfolds a ticked country's regions (All, each region, a narrowed region's provinces); the search box finds countries and areas by a word's start (`areaHits`). `panel/tick-row.tsx`: a Base UI checkbox named by its words through `aria-labelledby` (it is not a native input), 44 px on a phone. `test-render.tsx` renders with the page's messages. Tests in Spanish over the real pile.
- [x] **T006 — Occupations** · FR: FR-7 · Depends: T003, T004
      Done when: `family-lists.ts` gives the groups' families with offers in the countries ticked, the fullest first, a named family kept at zero, a ticked family's specialties; `occupations-section.tsx` with its search box and "Nothing matches"; tests over the real index and catalogues (Belgium, 7233, "naval").
      2026-12-02: done. `occupations/family-lists.ts` (`familyGroups`, `specialtiesOf`) and `occupations/occupations-section.tsx`. The box narrows the families and the specialties shown under ticked families, as the legacy did; the spec's example "naval" named only specialties, which the legacy finds only under a ticked family, so the spec now says so and the test types "industri". Tests over the real index and catalogues: Belgium's families the fullest first in each group, every country when none is ticked, a named family kept at zero, 7233's specialties, a ticked family's specialties dropped with it, "Nothing matches".
- [x] **T007 — The other sections** · FR: FR-8 to FR-13 · Depends: T003, T004
      Done when: experience, languages, degrees, title includes and excludes (`words-box.tsx`: commas, 8 words, 24 bytes, said back as typed), date posted, work mode, contract and pay (0 to 999, pay stated) set the plate's fields; component tests for each.
      2026-12-03: done. `choices/`: `option-group.tsx` (one or several options, Base UI toggle group), `experience-section.tsx` (the levels named by the seniority catalogue, the plate's years), `tick-list-section.tsx` (languages by the browser's names, degrees by the catalogue's), `words-box.tsx` (`wordsIn`; the plate's own normalising keeps 8 words of 24 bytes), `more-sections.tsx` (date posted, work mode, contract, pay; `payOf` keeps more than 999 at 999, as `normaliseProfile` does). The plan's one file per section became four files for six sections: they are a few lines each. Tests in Spanish for each.
- [x] **T008 — The code row** · FR: FR-14 · Depends: T004
      Done when: `code-row.tsx` shows the code, copies it (the note announced; selected when the browser refuses), reads a code committed over it (ticks it; a broken one said; empty clears; one with a town searched at once); component tests with the clipboard mocked and the legacy's plates.

      2026-12-03: done. `panel/code-row.tsx` (`CodeRow({ code, onCode })`): the code shown and replaced when the filters change it; Copy (Lucide's copy icon, a tick for 2 s) writes the clipboard and says so in a `role="status"` line; a refusal selects the code and says so; a code committed (Enter, or leaving the box) is handed to `onCode`, which answers `read`, `cleared` or `unreadable` (said under the box). What a code does (tick its filters, or search at once when it holds a town) is the page's, T009 and T011. Tests with the clipboard mocked and a plate made by the legacy's own code, with `#p=` in front too.

## Part C — The page

- [ ] **T009 — The panel assembled and when it searches** · FR: FR-5, FR-15 · Depends: T005 to T008
      Done when: `filter-panel.tsx` and `section.tsx` put the code row, Clear and the sections in one column, two from `md`, each folding with what it has set; the Filters button counts the sections set; a choice is searched on close, on Search, and 400 ms after the last change when results are on screen (fake-timer tests), writing `p` and `a` with `replaceHash`.
- [ ] **T010 — The bar** · FR: FR-2 to FR-4 · Depends: T002, T003
      Done when: `search-bar.tsx`, `distance-pill.tsx` and `use-bar.ts`: typing writes `q` (replace), Search pushes one entry (empty: `all`), the 400 ms re-search over words-only or newest results, a pasted plate read (or the note under the bar), the pill only with a town read; tests.
- [ ] **T011 — The search page** · FR: FR-1, FR-16 · Depends: T009, T010
      Done when: `search-page.tsx` composes the bar, the Filters button, the panel and `status-line.tsx` over `useOfferPile`, resets the panel and the bar when the address changes from outside; `src/app/[locale]/page.tsx` imports it (the placeholder home page and its messages go); each state's line (nothing asked, loading, N offers, no offer, not published, error with Try again).
- [ ] **T012 — End to end** · FR: FR-1 to FR-17 · Depends: T011
      Done when: `e2e/search-page.spec.ts` (the API mocked from 004's fixtures) passes on mobile, tablet and desktop: each locale's words and names, typing and the pill, the panel's ticks into the address, Back after two searches, a pasted legacy plate, Copy, one column at mobile and two at tablet and desktop, no horizontal scroll at 360 px; axe with the panel open in light and dark.

## Part D — Close

- [ ] **T013 — Close** · FR: all · Depends: T012
      Done when: `AGENTS.md`, `CLAUDE.md`, `MEMORY.md` and `features/README.md` (done) are updated; every check, e2e included, green.
