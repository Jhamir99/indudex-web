# Plan: CV reader

Implements `spec.md` (FR-1 to FR-13). Status: approved (2026-12-04). A port of the legacy's reader (`app/lib/cv.ts`, `app/lib/titles.ts`, `web/app/features/search/filters/useCvReader.ts`, its test `test/cv.test.mjs`, at `847ee526`) onto `005-filters`' search page and panel, reading the job titles indudex-scrapper's `019-cv-titles` publishes and indudex-api's `004-cv-titles` serves (both done, 2026-12-04: FR-13).

## 1. Constitution and spec check

- Only the spec's behaviour: PDF and text, up to four families, degrees, languages, added with Undo, the panel's button and a dropped file. No Word, no OCR, no specialties.
- The reading's rules tested with Vitest first, on the legacy's own cases; the page with Playwright on three sizes with axe in light and dark.
- The product rule (`AGENTS.md`): the file and its text never leave the browser. Checked by e2e on every request a reading makes.

## 2. Where it goes

- A new feature, `src/features/cv-reader/`. Its `index.ts` exports `useCvReader`, `CvButton`, `CvLine` and `CvDrop`.
- `005`'s `search-page.tsx` holds `useCvReader(pile, filters)` (one reading shared by the panel and the page), renders `CvDrop` around the page and `CvLine` under the bar while the panel is closed; `filter-panel.tsx` renders `CvButton` and `CvLine` beside Clear (spec FR-1, FR-10). Nothing else of 005 changes.
- The job titles are fetched with `src/lib/api/client.ts` (the only way to call indudex-api), at `/pile/{version}/catalogues/family-titles.json` for `pile.version`, typed by `pnpm api:types` (regenerated in T001 against indudex-api's `004-cv-titles`).
- The degrees' and languages' catalogues come from `pile.catalogues` (004), the families' names from `src/shared/labels.ts`.

## 3. Layout

```
src/features/cv-reader/
  index.ts
  read/
    fold.ts                 # Argus's fold (only U+0300–U+036F taken off: ł and ø stay), as 004's argus/text.ts and the scrapper's
    title-rules.ts          # the legacy's app/lib/titles.ts copied (titleRules: clean, phrase, index, find, winners), as the scrapper's gate does
    read-cv.ts              # the legacy's readCv ported: degrees, languages, up to four families; the trie built once per titles (WeakMap)
    file-text.ts            # a File to text: type and size checked, a PDF through pdf.js (first 10 pages, line ends kept), text as it is
  use-cv-reader.ts          # the reading's states, the titles fetched once per version, the ticks added through filters.choose, Undo
  cv-button.tsx             # "Read my CV": a hidden file input behind a button, its hint line
  cv-line.tsx               # what the reading did, in a live region, with Undo
  cv-drop.tsx               # the page's drop target and its hint while a file is dragged over
  test-fixtures/            # family-titles.json (the scrapper's cvTitles, real), CVs as PDF and text (README says how each was made)
e2e/cv-reader.spec.ts
```

Folders stay under 12 files with their tests.

## 4. Reading

- **The rules.** `read-cv.ts` is the legacy's `readCv` with its regexes and limits as they are: degrees by a degree word and a family stem on one line, the catch-all `engineering-any` dropped when a precise one is found; languages beside a level that is not a beginner's, or within eight lines under a "Languages" heading, each statement of a line read alone; families from every title found (`winners`), most often named first, the first four. `roles` (the titles found) is kept in the result for tests only: the spec ticks no words.
- **Titles.** `title-rules.ts` is the legacy's file copied whole (as the scrapper copied it for its gate, and `004` copied Argus): the same trie, the same longest-title-and-name rule (spec FR-5). A note in the file says to keep it in step with the scrapper's `gate/titles/title-rules.ts`.
- **PDF.** `pdfjs-dist` 6.5.438 (published 2026-11-01), imported dynamically only when a PDF is read (FR-4), its worker from this site (`new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)`, bundled by Turbopack; no CDN). A password-protected PDF (`PasswordException`) and a damaged one (`InvalidPDFException`) are told apart. The site sends no `Content-Security-Policy` yet (`next.config.ts`), so the worker needs no header change.
- **Files.** By extension and type: `.pdf` / `application/pdf`; `.txt`, `.md` / `text/*`. Over 20 MB, or another type: refused before reading. Under 200 characters of text: not a CV (FR-8).
- **Speed.** The trie over 51,000 titles is built once per version's titles and kept for the page (the legacy measured five to nine seconds without it). The reading runs on the main thread after the downloads; T008 measures a two-page CV with the CPU slowed four times. If a single task blocks the page for more than 200 ms there, the reading moves into a module Web Worker in that task (the pure `readCv` unchanged; the hook posts the text and the titles to it).

## 5. The screen

- **States** (`use-cv-reader.ts`): `idle`, `reading` (the file's name), `ticked` (what was added), `none` (nothing found), `refused` (type or size), `empty` (FR-8), `failed` (protected, damaged, titles not downloaded). The titles' download failing leaves no cached promise, so the next file fetches them again (the legacy's `familyTerms = null`).
- **Adding and Undo.** Before applying, the hook keeps the families, degrees and languages as they were; it applies through `filters.choose(now => …)` (union, so 005 searches it as any choice: `pending`, then on close, Search or the pause over results). Undo applies the kept lists back the same way. Undo is offered while the three lists are still what the reading left (compared by value on each render); any other change, or a new reading, ends it.
- **What it says.** "Ticked from your CV: Electrical engineers, Electronics engineers · degrees: Electrical · languages: Spanish, English", the families' names in the page's language (`labelOf`), degrees and languages likewise, in a `role="status"` line; the legacy's messages for the other states.
- **Drop.** `CvDrop` listens to `dragenter`/`dragover`/`dragleave`/`drop` on the page's root, only for drags carrying files (`dataTransfer.types` includes `Files`); the hint is an overlay with `aria-hidden` (the button is the accessible way in, spec NFR). The first file is read; the browser's own opening of a dropped file is prevented.
- **The button.** A `<label>` styled as a button over a visually hidden `<input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown">`, disabled until `pile` is loaded (FR-1); its value cleared after each choice so the same file can be read again. 44 px on a phone.

## 6. Words

- A `CvReader` namespace in `messages/{en,es,ca}.json`, English first, the legacy's Spanish and Catalan where its `app/lib/{es,ca}.ts` have the line (looked up by their English, as in 005 and 006); new lines (the drop hint, the size limit, the protected PDF, Undo) translated here.

## 7. Test strategy

- **Unit:** `read-cv.test.ts` over the real titles fixture and 004's real degrees and languages catalogues: the legacy's two CVs (English and Spanish) with its expectations, the spec's cases (FR-5 counts and the four-family limit, FR-6, FR-7's "Spanish (native), English (C1), Dutch (A2)"), nothing in, no titles; `title-rules` with the legacy's `test/titles.test.mjs` cases the reader relies on; `file-text.test.ts` with pdf.js's Node build over the fixtures (a two-page CV, an image-only PDF, a protected one, a damaged one, a text file, a 21 MB file, a `.docx`); `use-cv-reader.test.tsx` with msw answering the titles (once per version, again after a failure), adding to existing ticks, Undo and its end, the states' lines in Spanish; the components with Testing Library (button disabled before the pile, a chosen file read, the drop hint, the line's Undo).
- **e2e (`e2e/cv-reader.spec.ts`):** `serveApi` answers `family-titles.json` from the fixture; on each size: a PDF CV chosen in the panel ticks its families, degrees and languages and the line says so; Undo takes them back; a text CV; a Word file refused; an image-only PDF "no text"; a dropped CV (desktop); every request during a reading carries neither the file's name nor its text, and the titles are fetched only after the first reading; `/es` says the line in Spanish; axe with the line shown, light and dark.

## 8. Documentation updates

- `CLAUDE.md` (the feature's layout, pdf.js loaded on demand, the titles' route), `MEMORY.md` (007 built; for `009`'s privacy page: the CV is read on the device and nothing of it is kept), `features/README.md` (done); `pnpm-workspace.yaml` if pdf.js asks to run an install script (it should not).

## 9. Decisions

- 2026-12-03 (owner): PDF and text up to 20 MB; added with Undo; the panel's button and a dropped file; up to four families; the titles from ESCO and the families, published by the scrapper and served by the API (done 2026-12-04).
- Plan: the legacy's reader and title rules copied, not rewritten. Why: the same results as indudex.com and as the scrapper's gate on the same titles; its test comes along.
- Plan: the titles fetched through `src/lib/api/client.ts` by the feature itself, not through `004`. Why: 004's door to the API is for the search's files; the CV reader is the only reader of this catalogue, and `client.ts` is the shared way in.
- Plan: the main thread first, a Worker only if T008 measures a long task. Why: the trie made the legacy's reading fast; a Worker in Next 16 adds a bundling path worth taking only when needed.
