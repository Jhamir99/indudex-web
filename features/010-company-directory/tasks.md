# Tasks: Company directory

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency and have a verifiable "Done when". Every task ends with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` green, run with `&&` and no pipe; tasks with a screen also `pnpm test:e2e`.

**Depends:** `004`, `005`, `006`, `009` (done); indudex-api `005-company-directory` (PR #3) and indudex-scrapper `020-published-activities` (merged).

## Part A — Groundwork

- [x] **T001 — Types, exports and fixtures** · FR: FR-12, FR-13 · Depends: —
      Done when: `pnpm api:types` regenerated against indudex-api's `005` (the three routes, `activities.json`); `offer-pile/index.ts` exports `readPile`, `readQuery`, `compileGazetteer`, `countryNames`, `companyKey`, `nameKey`, `bucketOf`; `directory/test-fixtures/` holds a slice of real files in our processor's shape (a directory, Norway's register, the card files of the slice's companies, `activities.json`) with a `README.md` saying how each was made.
      2026-12-04: done. `pnpm api:types` against the local indudex-api on `feat/005-company-directory` (PR #3, not merged yet): `PublishedCompanies`, `RegisterCompanies`, `PublishedCompanyCards` and `Activities` typed. `offer-pile/index.ts` exports `readPile`, `readQuery`, `compileGazetteer`, `countryNames` (and the `Gazetteer`, `CountryNames` types), `companyKey`, `nameKey`, `bucketOf`. `scripts/directory-fixtures.mts` slices indudex.com's real `data/` files (fetched for the API's T003) with the scrapper's own `cardKey`: 219 employers (the 150 with most offers and the 69 whose cards are in `cards/0.json`), 423 Norwegian register companies, the 461-card file, the scrapper's `activities.json`; indudex.com's legacy `more` count and towns without a country dropped (our processor's shape). Prettier skips the folder.
- [x] **T002 — Places, shared** · FR: FR-5 · Depends: —
      Done when: `area-lists.ts` (with its test) moved to `src/shared/places/` by `git mv`; the ticks of `places-section.tsx` drawn by a `PlacePicker` there; 005's tests and e2e pass unchanged in what they check. A commit of its own.
      2026-12-04: done. `git mv`: `filters/places/area-lists.ts` (and its test) to `src/shared/places/` (its `Regions` type now from `src/lib/api/schema`: shared code imports no feature; the test reads 004's regions fixture by path), `filters/panel/tick-row.tsx` to `src/shared/ui/tick-row.tsx` (five importers updated). `src/shared/places/place-picker.tsx` (`PlacePicker` over a `PlaceChoices` interface: the countries ticked, the lists and ticks of each, and the four tick operations) holds the countries, regions and provinces and the search box that were 005's; `places-section.tsx` orders the countries, passes the filters as the choices, and keeps Remote. Its words moved to a `Places` namespace (`searchPlaces`, `nothingMatches`, `places`, `regionsOf`, `allRegions`, the same texts), the three only the picker used removed from `Filters`. 715 unit tests and 217 e2e unchanged.

## Part B — The rules

- [x] **T003 — Keys and search** · FR: FR-4, FR-9 · Depends: T001
      Done when: `rows/card-key.ts` (`cardKey`, `cardFile`) and `rows/index-search.ts` (the legacy's, over 004's exports); tests: the legacy's `index-search.test.mjs` cases; three fixture companies' keys in the files the processor wrote them in.
      2026-12-04: done. `rows/index-search.ts` (`searchForms`, `readSearch` over 004's `readQuery` and `nameKey`, `holds`, `holdsHere`, `closeness`, `rank`, `findEmployers`) and `rows/card-key.ts` (`cardKey`, `cardFile`: 004's `companyKey` and `bucketOf` over 512), the legacy's as they were. Tests: every case of the legacy's `index-search.test.mjs` over 004's real countries catalogue; and more than the plan's three: every fixture employer and Norwegian register company whose card is in `cards/0.json` (over 30 and over 5) has `cardFile` 0, as the processor filed them.
- [x] **T004 — Rows and lists** · FR: FR-2, FR-3, FR-4, FR-5 · Depends: T002, T003
      Done when: `rows/companies.ts` and `rows/list.ts` ported; tests: the legacy's `directory.test.ts` cases (counts in places, register companies at 0, a country named, the closest first, both orders), and a row's work done once.
      2026-12-04: done. `rows/companies.ts` (`companyKinds`: `Employer` and `Registered` rows, their place text, search forms, countries and note worked out when first read and kept on the whole row) and `rows/list.ts` (`listFor`, `alphabetise`, `isCountry`, the row types), the legacy's as they were. Their place helpers in `src/shared/places/areas.ts` (`countryOfArea`, `isAreaCode`, `isAreaPlace`, `countryOfPlace`, `inChosen`): 004's `narrow/areas.ts` and `address/search-address.ts` now re-export the shared `countryOfArea` and `isAreaCode`, and 005's `use-filters.ts` its own copy of `countryOfArea` gone. Tests: the legacy's `directory.test.ts` cases (counts in places chosen, TECDATA said by Barcelona and reading its row's forms, both orders, the countries named or held, the A to Z) and two more: a register company at 0 in its place with its note and country, and a row's place forms worked out once.
- [ ] **T005 — The card's model** · FR: FR-8 · Depends: T003
      Done when: `panel/card-model.ts` ported (count and here, seeks and shares, where, pay, work mode, sector by register and table, size, whose, all and away, notes) with the `Directory` messages it needs; tests: the panel's cases of `company-cards.test.mjs` in Spanish, a register company's sector, size and website.

## Part C — The page

- [ ] **T006 — Data and address** · FR: FR-5, FR-6, FR-9 · Depends: T001, T004
      Done when: `data/directory-files.ts`, `data/use-directory-data.ts`, `data/address.ts`; tests with msw: the countries before the employers, the registers one by one, each file once per version, a failure with Try again; every address form read and written back.
- [ ] **T007 — The Index page** · FR: FR-1 to FR-6, FR-11 · Depends: T006
      Done when: `directory-page.tsx` and the route `/[locale]/directory` with its title; "Index" first in the header's menu; the views, order, search (150 ms), places, status line (live), 200 rows and Show more pressing itself, Show earlier; tests in Spanish for each.
- [ ] **T008 — The panel** · FR: FR-7, FR-8 · Depends: T005, T007
      Done when: shadcn's `popover` and `sheet` in `src/shared/ui/`; `panel/panel-layer.tsx`, `company-panel.tsx`, `use-company-panel.ts`; tests: a popover from `md` and a sheet on a phone, named by the company, focus in and back, Escape and outside, the card read ahead, a card that fails.

## Part D — Around, end to end, close

- [ ] **T009 — The employer's link and the about lines** · FR: FR-9, FR-10 · Depends: T007, T008
      Done when: 006's employer links to `/directory#employer/<name>`, which opens its row's panel (or searches an unknown name); 009's privacy and contact pages carry the Index's lines; tests.
- [ ] **T010 — End to end** · FR: FR-1 to FR-11 · Depends: T009
      Done when: `serveApi` answers the directory's files; `e2e/directory.spec.ts` passes on mobile, tablet and desktop: countries and a country's search, companies with search, order and a place (its address), a panel by keyboard, an offer's employer, Show more, `/es` and `/cat`, no horizontal scroll at 360 px, axe light and dark with a panel open.
- [ ] **T011 — Measured and closed** · NFR: Speed · Depends: T010
      Done when: typing over the whole real directory and Norway's register with the CPU slowed four times is measured (the longest task recorded; over 200 ms, the matching moves into a Web Worker in this task); `CLAUDE.md`, `MEMORY.md` and `features/README.md` (done) updated; every check, e2e included, green.
