# Spec: CV reader

Status: approved (2026-12-04). Written from the outline, the legacy's reader (`app/lib/cv.ts`, `web/app/features/search/filters/{useCvReader.ts,FilterPanel.tsx}`, `web/scripts/assemble.mjs` and `builder/gate.ts`'s `familyTerms` at `847ee526`), the search page of `005-filters`, indudex-scrapper's `003-catalogues` (FR-6: the processor's `titles` list is never published) and the owner's answers of 2026-12-03: the job titles the reader knows are ESCO's and the families' own, published as a new catalogue (not the legacy's list, which included `titles`); PDF and plain text only; what a CV finds is added to the filters with an Undo; "Read my CV" in the panel and a CV dropped on the search page; up to four occupation families, never a specialty; a generous size limit (20 MB); the job titles' catalogue built and served first, by indudex-scrapper and indudex-api, then this feature planned.

## 1. Context and goal

`005-filters` gives the search page its Filters panel, where the visitor ticks occupations, degrees and languages by hand among hundreds of choices. The legacy also read a CV: the visitor chose a PDF or a text file, the browser read it, and the occupations its job titles belong to, the degrees it names and the languages it lists at a working level were ticked. The file and its text never left the browser (a product rule in `AGENTS.md`).

The legacy knew about 80,000 job titles, from ESCO and from the processor's own list of titles. That list is internal to the processor now (some of its sources allow occupational use only), so the new site cannot ship it.

**Goal:** read a CV in the browser, on the visitor's request, and tick the filters it suggests, saying what was ticked and letting the visitor undo it, without the file or its text leaving the device.

**Why:** ticking the filters by hand is the slowest step to a useful search; a CV says most of it already. Doing it on the device keeps the promise that nothing about the visitor is sent or kept.

## 2. Users

- **Visitor** on a phone, a tablet or a desktop with a CV as a PDF or a text file, in any language the site reads offers in.
- **indudex-scrapper and indudex-api** (indirectly): publish and serve the job titles the reader knows.

## 3. User stories

- As a visitor, I want to hand the site my CV and have my occupations, degrees and languages ticked, so I search without going through the lists.
- As a visitor, I want to know my CV is read on my device and sent nowhere.
- As a visitor, I want to see what my CV ticked, and to undo it in one step if it got it wrong.
- As a visitor on a desktop, I want to drop my CV on the page instead of looking for a button.
- As a visitor whose CV could not be read, I want to know why and what to do instead.

## 4. Functional requirements

### Part A — Handing over the CV

**FR-1 — Read my CV.**
The Filters panel shall offer "Read my CV" beside the code row and Clear, which opens the device's file picker for a PDF or a text file, with a line under it saying that the file is read on this device and ticks occupations, degrees and languages.
_Acceptance:_ WHEN the visitor presses "Read my CV" and chooses a file, THE SYSTEM SHALL read it. WHILE the search's offers and catalogues are not loaded yet, THE SYSTEM SHALL keep the button disabled.

**FR-2 — A CV dropped on the search page.**
The system shall read a file dropped anywhere on the search page as if chosen with "Read my CV", showing a hint ("Drop your CV to read it on this device") while a file is dragged over the page.
_Acceptance:_ WHEN a file is dragged over the search page, THE SYSTEM SHALL show the hint. WHEN it is dropped, THE SYSTEM SHALL read it. WHEN several files are dropped, THE SYSTEM SHALL read the first only. WHEN the drag leaves the page without a drop, THE SYSTEM SHALL hide the hint.

**FR-3 — Files it reads.**
The system shall read a PDF (its text, the first 10 pages) and a plain text file. Any other file, or one larger than 20 MB (a CV is seldom over 2 MB; a PDF full of pictures still fits), is not read, and the visitor is told why.
_Acceptance:_ WHEN a Word document or an image is chosen or dropped, THE SYSTEM SHALL say only PDF and text files are read, and tick nothing. WHEN a file is larger than 20 MB, THE SYSTEM SHALL say so before reading anything of it, and tick nothing. WHEN a PDF has more than 10 pages, THE SYSTEM SHALL read its first 10.

### Part B — Reading

**FR-4 — On this device only.**
The file, and the text read from it, shall stay in the browser: no request carries either, nothing of them is stored, and the text is let go once the reading ends. What the reader needs that the page does not have yet (the job titles, the PDF reader) is downloaded from this site when the first CV is read, and not before.
_Acceptance:_ WHEN a CV is read, THE SYSTEM SHALL make no request carrying the file, its name or its text (e2e: every request during a reading is checked). WHILE no CV has been read, THE SYSTEM SHALL download neither the job titles nor the PDF reader.

**FR-5 — Occupations.**
The system shall find the job titles the CV names, in any of the catalogue's languages, among ESCO's titles of each occupation family and the families' own terms (§1), and tick the families they belong to: up to four, the most often named first. A specialty inside a family is never ticked.
_Acceptance:_ WHEN a CV names "electrical engineer" three times and "maintenance technician" once, THE SYSTEM SHALL tick the electrical engineers' family first, then the other's. WHEN a CV names titles of six families, THE SYSTEM SHALL tick the four most named. WHEN a title is part of a longer title that names another family, THE SYSTEM SHALL count the longer one (the legacy's rule).

**FR-6 — Degrees.**
The system shall tick each degree family a line of the CV names with a degree word ("degree", "grado", "ingeniería", "bachelor", …) and the family's word, by the degree catalogue's own words; the catch-all "any engineering degree" only when no more precise one is found.
_Acceptance:_ WHEN a line reads "Grado en Ingeniería Eléctrica", THE SYSTEM SHALL tick the electrical degree family and not the catch-all. WHEN a line names the family's word without a degree word, THE SYSTEM SHALL not tick it.

**FR-7 — Languages.**
The system shall tick each language the CV lists at a working level: named beside a level that is not a beginner's ("C1", "fluent", "nativo", "courant", …), or within eight lines under a "Languages" heading; each statement of a line ("Spanish (native), English (C1), Dutch (A2)") read on its own.
_Acceptance:_ WHEN a CV reads "Spanish (native), English (C1), Dutch (A2)", THE SYSTEM SHALL tick Spanish and English and not Dutch. WHEN a language is named only in a sentence far from a heading and without a level, THE SYSTEM SHALL not tick it.

**FR-8 — Not a CV.**
A file with less than 200 characters of text (an empty file, a scanned PDF with no text in it) shall not be read as a CV: the visitor is told it has no text to read and to tick the filters by hand.
_Acceptance:_ WHEN a PDF holds only images, THE SYSTEM SHALL say it found no text, and tick nothing.

### Part C — What it ticks

**FR-9 — Added to the filters, and searched.**
What the CV finds shall be added to what is already ticked (nothing unticked), and searched as any change of the panel's choices is (`005`): when the panel closes, on Search, or after the pause when results are shown. The ticks land in the profile code, as every filter does.
_Acceptance:_ WHEN Spanish was ticked by hand and the CV finds English, THE SYSTEM SHALL tick both. WHEN the reading ends with results on screen, THE SYSTEM SHALL search with the new ticks as 005 does for a choice.

**FR-10 — What was ticked, and Undo.**
After a reading, a line shall say what was ticked ("Ticked from your CV: Electrical engineers, Electronics engineers · degrees: Electrical · languages: Spanish, English") with Undo, which puts the occupations, degrees and languages back as they were before the reading. The line shows in the panel, or under the bar when the panel is closed. Undo is offered until the filters change again or another CV is read.
_Acceptance:_ WHEN Undo is pressed, THE SYSTEM SHALL restore the ticks of before the reading, and search as for any choice. WHEN the visitor ticks or unticks anything after the reading, THE SYSTEM SHALL no longer offer Undo. WHEN the CV finds nothing the site filters by, THE SYSTEM SHALL say so ("Nothing of ours found in that CV; tick the filters by hand") and tick nothing.

**FR-11 — While reading, and when it fails.**
While a CV is read, the line shall say so ("Reading cv.pdf…"); a reading that fails (a damaged or password-protected PDF, the job titles not downloaded) shall say why in words, tick nothing, and leave the visitor free to try again.
_Acceptance:_ WHEN a password-protected PDF is chosen, THE SYSTEM SHALL say it is protected and cannot be read. WHEN the job titles fail to download, THE SYSTEM SHALL say the reading failed and read the next CV chosen afresh, downloading them again.

**FR-12 — Words in three languages.**
Every word of the reader shall come from `messages/{en,es,ca}.json`, from the legacy's own translations where they exist; the families', degrees' and languages' names in the page's language.
_Acceptance:_ The messages' test passes; e2e in `/es` shows the line of what was ticked in Spanish.

### Part D — The job titles it knows (other repositories)

**FR-13 — A published catalogue of job titles.**
Each version the processor publishes shall hold, beside its seven catalogues, a catalogue of the job titles of each occupation family in every language it has (ESCO's titles and alternative titles of the family's ISCO groups, and the family's own terms), credited as ESCO's licence asks and built from nothing whose licence forbids publishing it (never the processor's internal `titles`); indudex-api shall serve it as it serves the others (by version, cached for good, compressed).
_Acceptance:_ indudex-scrapper's and indudex-api's own specs (a feature in each, written before this one is planned); here: WHEN the visitor reads a CV, THE SYSTEM SHALL use the job titles of the same version as the offers it searches.

## 5. Non-functional requirements

- **Privacy:** FR-4 is the product's rule: the file, its name and its text never leave the browser and are never stored; only the ticks (in the address, as every filter) remain. The line under the button says so in plain words.
- **Speed:** the page stays usable while a CV is read (typing, scrolling); a two-page CV is read within 3 seconds on a mid-range phone once the job titles are downloaded (the legacy's first version held the page five to nine seconds). The reader and the titles are downloaded only on the first reading.
- **Responsive:** the button and the line work on a phone, a tablet and a desktop (44 px targets on a phone); dropping is offered where the device can drag files.
- **Accessible:** WCAG 2.2 AA (axe in e2e, light and dark); the button is reachable and usable by keyboard; the line's changes are announced (a live region); the drop hint is not the only way in.

## 6. Edge cases

- A CV in a language none of the titles are in: occupations may be found nowhere; degrees and languages as their catalogues allow; FR-10's "nothing found" when none.
- A CV that names a title of a family the site does not list (a nurse): nothing ticked for it.
- A second CV read after a first: its findings are added too; Undo goes back to before the second.
- A CV read while the panel's choices are not searched yet: the findings join them; Undo restores the choices as they were, searched or not.
- A file chosen, then the page left before the reading ends: nothing ticked, nothing kept.
- A text file in an encoding other than UTF-8: read as the browser decodes it; a garbled one ends in FR-10's "nothing found" or FR-8.
- A file over 20 MB: refused before reading (FR-3); under it, a long PDF is still read only to its tenth page.

## 7. Out of scope

- Word documents, images and scanned PDFs (no OCR).
- Ticking specialties inside a family, or more than four families.
- Reading anything else from the CV (name, contact, years of experience, pay, towns): only occupations, degrees and languages.
- Keeping the CV or what it found for a later visit beyond the profile code.
- Publishing and serving the job titles (FR-13): indudex-scrapper's and indudex-api's features.

## 8. Completion criteria

- FR-1 to FR-12 pass their acceptance tests (the reading's rules with Vitest over the legacy's cases and sample CVs in several languages; the page with Playwright on mobile, tablet and desktop, axe light and dark, every request of a reading checked).
- FR-13 is built and served by indudex-scrapper and indudex-api, and the web reads the titles of the version it searches.
- `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` and `pnpm test:e2e` green.

## 9. Open questions

- None. (2026-12-03: a generous size limit, 20 MB; FR-13 first, a feature in indudex-scrapper that publishes the job titles' catalogue and one in indudex-api that serves it, then 007's plan against real data.)
