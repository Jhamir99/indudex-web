# Tasks: CV reader

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency and have a verifiable "Done when". Every task ends with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` green, run with `&&` and no pipe; tasks with a screen also `pnpm test:e2e`.

**Depends:** `005-filters` (done); indudex-scrapper `019-cv-titles` and indudex-api `004-cv-titles` (done 2026-12-04).

## Part A — Reading

- [x] **T001 — The API's types and the titles** · FR: FR-13 · Depends: —
      Done when: `pnpm api:types` regenerated against indudex-api with `004-cv-titles` (the route's `file` lists `family-titles.json`, `FamilyTitles` typed); `cv-reader/test-fixtures/family-titles.json` is the scrapper's `cvTitles` over its committed catalogues, matching 004's fixture pile's families, with a `README.md` saying how it was made (Prettier skips the folder).
      2026-12-04: done. `pnpm api:types` against the local indudex-api on its `feat/004-cv-titles` branch (PR #1, not merged yet): the route's `file` lists `family-titles.json`, `Catalogue` includes `FamilyTitles`, `TitlesOfFamily` typed. `scripts/cv-titles.mts` (as `legacy-plates.mts`) runs the scrapper's built `cvTitles` over its committed catalogues and writes `cv-reader/test-fixtures/family-titles.json` (from indudex-scrapper@28b7fdb, 1.98 MB); its 71 families are exactly those of 004's fixture `families.json`. The folder is in `.prettierignore`.
- [x] **T002 — Title rules** · FR: FR-5 · Depends: —
      Done when: `read/fold.ts` (Argus's fold) and `read/title-rules.ts` (the legacy's `app/lib/titles.ts` copied whole, a note to keep it in step with the scrapper's copy) exist; tests: the legacy's `titles.test.mjs` cases for `clean`, `index`, `find` and `winners`, and the fold keeping ł and ø.
      2026-12-04: done. `read/fold.ts` (Argus's: NFD, U+0300–U+036F off, lower case; the legacy's `engine.js` fold was Argus's) and `read/title-rules.ts` (the legacy's `titles.ts` at `847ee526`, its `➤` comment markers dropped, nothing else changed; a note to keep it in step with the scrapper's copy). `title-rules.test.ts`: the legacy's fourteen hand-made cases (index and regex agree), the longest title per list, an empty index, its 4,000 generated texts from the legacy's seed (drawn from the titles fixture instead of `isco.json`: the same ESCO titles; over 5,000 found, none differing), `winners` (a title inside a longer one; a name before an alternative), and the fold (ł and ø kept).
- [ ] **T003 — What a CV says** · FR: FR-5, FR-6, FR-7, FR-8 · Depends: T001, T002
      Done when: `read/read-cv.ts` ports `readCv` (the trie once per titles); tests over the real titles and 004's real degrees and languages catalogues: the legacy's English and Spanish CVs with its expectations, a CV naming six families ticks four (most named first), "Grado en Ingeniería Eléctrica" without the catch-all, "Spanish (native), English (C1), Dutch (A2)", a language named far from a heading without a level not taken, nothing in, no titles.
- [ ] **T004 — The file's text** · FR: FR-3, FR-4, FR-8, FR-11 · Depends: —
      Done when: `pdfjs-dist` 6.5.438 is installed (exact version); `read/file-text.ts` reads a text file as it is and a PDF's first 10 pages through a dynamically imported pdf.js (its worker from this site), refuses another type or a file over 20 MB before reading, and tells a protected PDF from a damaged one; fixtures (a two-page CV, an 11-page one, an image-only PDF, a protected one, a damaged one, a `.docx`) with their `README.md`; tests with pdf.js's Node build over each.

## Part B — On the page

- [ ] **T005 — The reading's states, the ticks and Undo** · FR: FR-4, FR-9, FR-10, FR-11, FR-12 · Depends: T003, T004
      Done when: `use-cv-reader.ts` and the `CvReader` messages (en, es, ca; the legacy's where it has them); tests with msw: the titles fetched only at the first reading and once per version, fetched again after a failure; a reading adds to existing ticks through `choose` (so `pending`); Undo puts back the three lists and searches as a choice; Undo ends after another change or another reading; each state's line in Spanish; nothing found ticks nothing.
- [ ] **T006 — Button, line and drop** · FR: FR-1, FR-2, FR-10 · Depends: T005
      Done when: `CvButton`, `CvLine`, `CvDrop` exported by `cv-reader/index.ts`; 005's `filter-panel.tsx` shows the button and the line beside Clear, `search-page.tsx` holds the reading, the drop target and the line under the bar while the panel is closed; component tests: the button disabled before the pile, a chosen file read and the input cleared, the hint while a file is dragged and gone on leave, the first of several dropped files read, the line's Undo; 005's page tests still pass.
- [ ] **T007 — End to end** · FR: FR-1 to FR-12 · Depends: T006
      Done when: `e2e/cv-reader.spec.ts` passes on mobile, tablet and desktop: a PDF and a text CV tick their filters and the line says what, Undo, a Word file refused, an image-only PDF told it has no text, a dropped CV (desktop); during a reading no request carries the file's name or its text, and none asks for the titles before the first reading; `/es` in Spanish; axe with the line shown, light and dark.

## Part C — Close

- [ ] **T008 — Measured and closed** · NFR: Speed · Depends: T007
      Done when: a two-page CV read with the CPU slowed four times (Playwright, CDP) is timed after the downloads (spec: under 3 s) and its longest task recorded here (over 200 ms: the reading moves into a Web Worker in this task); `CLAUDE.md`, `MEMORY.md` (with the note for 009's privacy page) and `features/README.md` (done) are updated; every check, e2e included, green.
