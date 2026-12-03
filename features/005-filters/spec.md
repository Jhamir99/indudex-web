# Spec: Filters

Status: approved (2026-12-02). Written from the outline, the legacy's search page and panel (`web/app/features/search/{SearchPage.tsx,filters/FilterPanel.tsx,filters/useFilters.ts,filters/CodeRow.tsx}`, `web/app/components/places/{PlacePicker.tsx,ticks.ts}`, `app/lib/{areas,area-lists}.ts` with `test/areas.test.mjs`, at `26dba50`, `docs/research/{front-controls,filter-sections}.md`), the search engine of `004-offer-pile`, and the owner's answers of 2026-12-02: 005 builds the search page itself at `/[locale]` (the bar, the Filters button and the panel; `006` adds the results under it, `008` the first page's own content when nothing is asked); the CV reader's button waits for `007`; a choice is searched as the legacy did (when the panel closes or Search is pressed, and after a short pause when results are on screen).

## 1. Context and goal

The visitor's whole profile is the plate (`003-plate`), and the search runs from the address after `#` (`004-offer-pile`: the plate `p`, the words `q`, the distance `r`, the regions `a`, `all`, `co`, `dbg`). Nothing yet lets a visitor set them: the address can only be typed by hand.

The legacy's search page had a bar on top (the words, a distance pill when a town is typed, Search) and a Filters button that opened the panel under it: the visitor's code on top (to copy, or to paste over), then the filters in folding sections, each saying what it has set while folded. A tick showed at once (the marks, the count on Filters, the code) but searched only when the panel closed or Search was pressed; over results already shown, after a pause for the next tick, because people took a list that did not move for filters that did not work.

**Goal:** the search page with its bar and its filter panel, writing the plate and the search's parts of the address as the legacy did, responsive on mobile, tablet and desktop, accessible, in the three languages.

**Why:** the search (004) needs a way in; the results (006), the CV reader (007) and the first page (008) build on this page.

## 2. Users

- **Visitor** on a phone, a tablet or a desktop: types words, picks places and filters, copies the code to keep the search, pastes one to get it back.
- **The other features**: `006` draws the results under the bar; `007` adds "Read my CV" to the panel; `008` fills the page when nothing is asked.

## 3. User stories

- As a visitor, I want to type "PLC Girona" and press Search, and pick a distance once a town is read.
- As a visitor, I want to tick my occupations and countries, narrowing to regions, specialties, experience, languages, degrees, work mode, contract and pay, and see at once what I set.
- As a visitor, I want my choices searched without having to find a button, but not the page jumping at every tick.
- As a visitor, I want my code shown so I can copy it, and to paste a code (mine, or the old site's) and get my filters back.
- As a visitor using a keyboard or a screen reader, I want every control reachable, named and announced.

## 4. Functional requirements

### Part A — The page and the bar

**FR-1 — The search page.**
`/[locale]` (`/en`, `/es`, `/cat`) shall be the search page: the bar, the Filters button and the panel, replacing the placeholder home page. While nothing is asked (`004`'s "nothing asked"), the page shows only the bar and a one-line invitation (`008` fills it later); while the pile is not published or failed, a line says so, with Try again for a failure. Until `006`, under the bar a status line says what the search is doing (loading its parts, "N offers match", "No offer matches") from `useOfferPile`.
_Acceptance:_ e2e on mobile, tablet and desktop: the page in each locale; nothing asked, a search's count, and the not-published and error lines with the API mocked.

**FR-2 — The words.**
The bar's box shall hold `q`. Typing writes `q` in the address at once, replacing the entry (no history step per key), so the list narrows as the words change (`004` FR-15); over a list that is a page of the whole pile (words alone, or the newest offers), the search runs again once typing pauses (400 ms). Search (the button, or Enter) runs the search with the words and the filters set, adding one history entry, so Back returns to the previous search; Search with nothing typed and nothing set asks for the newest offers (`all`).
_Acceptance:_ Tests: typing writes `q` with `replaceState`; Search adds one history entry; Search on an empty bar writes `all`; e2e: Back after two searches shows the first.

**FR-3 — A code pasted in the bar.**
A plate pasted in the bar (alone, or with `#p=` or `p=` in front, `003-plate` FR-7) shall load the filters it packs and search them, the bar emptied. What looks like a plate (a figure and a capital in one long word) but does not read is said under the bar and searched as words, as the legacy did.
_Acceptance:_ Tests: a legacy plate pasted sets the filters and `p`; `#p=<plate>` too; a changed character gives the note and a search of the words.

**FR-4 — The distance.**
When the words name a town (the search's reading has towns, `004` FR-13), a distance pill shall offer 25, 50, 100 and 200 km (100 by default); a change writes `r` and searches. With no town read, the pill is not shown.
_Acceptance:_ Tests: the pill hidden for "PLC", shown for "PLC Girona" with 100 chosen; picking 50 writes `r=50`.

### Part B — The panel

**FR-5 — Opening and closing.**
The Filters button shall open and close the panel under the bar, saying how many sections have something set ("Filters · 3"); it is a disclosure (`aria-expanded`, `aria-controls`). The panel holds, in order: the code row (FR-14), Clear, and the filter sections (FR-6 to FR-13). Each section folds; folded, it says beside its name what it has set (two names, then "and 3 more") and is marked when something is set. One column on mobile, two from tablet width.
_Acceptance:_ Tests: the count follows the sections set; e2e: open, close, a section folded and unfolded with the keyboard, one column at mobile width, two at tablet and desktop; axe (WCAG 2.2 AA) passes with the panel open, light and dark.

**FR-6 — Places.**
The places section shall list the countries with offers, by name in the page's language (and any the plate names without offers today), the ones ticked when the panel opened first; a Remote tick ("no fixed country") below. A ticked country unfolds its regions and provinces in use (`regions.json` of the pile's version), all ticked at first (the whole country): unticking some narrows to the rest, written to `a` as the legacy wrote it (a region's code when all its provinces are ticked, the provinces otherwise; nothing for the whole country). A search box finds a country, region or province by name; a region or province found ticks its country with that area.
_Acceptance:_ The legacy's `test/areas.test.mjs` cases of the ticks and codes (`codesFrom`, `ticksFrom`, `codesOf`, `ticksOf`) pass ported, and tests and over the real `regions.json`: Spain ticked writes no `a`; unticking all of Spain's regions but Catalonia writes `a=ES51`; Girona alone writes `a=ES512`; untick Spain forgets its regions.

**FR-7 — Occupations.**
The occupations section shall list the families grouped as the catalogue groups them, each group's families with offers in the countries ticked (all countries when none is), the fullest first (by the index's counts; the counts are not shown), and any family the plate names even at zero. A ticked family shows its specialties (the catalogue's occupations of that family with offers, the fullest first); unticking a family drops its specialties. A search box narrows the rows by name, in the page's language; "Nothing matches" when no row holds the words; a ticked row stays listed.
_Acceptance:_ Tests over the real index and catalogues: Belgium ticked lists Belgium's families, the fullest first; ticking 7233 shows its specialties; unticking it drops them from the plate; a word in the box keeps only the families, and the specialties shown under ticked ones, whose names hold it (as the legacy: a specialty is found only under a ticked family).

**FR-8 — Experience.**
The experience section shall offer the level (any, junior, mid-level, senior) and "Up to N years" (the plate's steps: any, 1, 2, 3, 5, 7, 10, 15).
_Acceptance:_ Tests: each choice is the plate's `level` and `maxYears`.

**FR-9 — Languages and degrees.**
Two sections shall list the catalogue's languages and degree families, by name in the page's language, ticked into the plate's `languages` and `degrees`.
_Acceptance:_ Tests: a tick sets the plate; the names are the page's language's.

**FR-10 — Title words.**
"Title includes" and "Title excludes" shall take words separated by commas, read when the box is left or Enter is pressed: at most 8, each at most 24 bytes (the plate's limits), said back as typed; they are the plate's `roles` and `noWords`.
_Acceptance:_ Tests: "naval architect, mooring" gives two roles; a ninth word is dropped; the box keeps the words as typed.

**FR-11 — Date posted.**
The section shall offer any time, 1, 3, 7, 30 and 90 days (the plate's steps).
_Acceptance:_ Tests: each choice is the plate's `posted`.

**FR-12 — Work mode and contract.**
Work mode shall offer on-site, hybrid and remote (any number); contract, "Hide temporary".
_Acceptance:_ Tests: the plate's `modes` and `noTemp`.

**FR-13 — Pay.**
"Minimum salary" shall take thousands of euros a year (0 to 999, the plate's range) and "Pay stated" (only offers that state pay).
_Acceptance:_ Tests: "45" is `minPay: 45`; 1200 is refused at 999; the tick is `payStated`.

**FR-14 — The code row.**
On top of the panel, the visitor's code (the plate of what the panel holds) shall be shown, with Copy (its icon turns into a tick and a note says it was copied, read out by screen readers; when the browser will not copy, the code is selected and the note says so). Typed or pasted over and committed (Enter, or leaving the box), a code that reads ticks the filters it packs; one that does not read is said and changes nothing; emptied, the filters are cleared. A code with a town (an older one) is searched at once, which moves the town into the bar (`004` FR-3).
_Acceptance:_ Tests: the code follows each tick; Copy writes the clipboard and announces it; a legacy plate pasted ticks its filters; a broken one says so; empty clears.

**FR-15 — When a choice is searched.**
A choice shall show at once (the ticks, a family's specialties, the marks, the count on Filters, the code) and be searched when the panel closes or Search is pressed; when results are on screen, also 400 ms after the last tick. Searching a choice writes `p` and `a` in the address without a history entry (`003-plate` FR-6). Clear empties every filter and the code.
_Acceptance:_ Tests with fake timers: ticks without results write nothing until the panel closes; with results, one search 400 ms after the last of three quick ticks; Clear empties the plate.

**FR-16 — From the address to the panel.**
Whenever the address changes from outside the panel (a link, Back, a pasted address), the panel and the bar shall show what it holds: the plate's filters ticked, the regions ticked from `a`, the words in the bar, the distance.
_Acceptance:_ Tests: an address with a plate, `a`, `q` and `r` sets the panel and the bar; Back after a search sets them back.

### Part C — Everywhere

**FR-17 — Words and labels in three languages.**
Every word of the page shall come from `messages/{en,es,ca}.json` (written in English first); catalogue names (families, occupations, languages, degrees) shall be the catalogue's label in the page's language, the English one when it has none; country, region and province names the browser's (`Intl.DisplayNames`) or `regions.json`'s in the page's language.
_Acceptance:_ The message keys' test (`src/i18n/messages.test.ts`) passes; e2e in `/es` and `/cat` shows Spanish and Catalan names.

## 5. Non-functional requirements

- **Responsive:** mobile-first; touch targets of 44 px on mobile; no horizontal scroll at 360 px; the panel's lists scroll inside their section, not the page.
- **Accessible:** WCAG 2.2 AA (axe in e2e, light and dark); every control labelled; the Filters button a disclosure; the copy note and the search's status line live regions; focus never lost when the panel opens, closes or redraws.
- **Privacy:** the profile goes only into the address after `#` (never a query string, storage or a request); the panel downloads nothing but the pile's own files (`004`).
- **Speed:** a tick shows in the same frame on a mid-range phone; the panel's lists render the ~70 families and ~45 countries without lag.

## 6. Edge cases

- A plate naming a family, a country or a language the current catalogues or index no longer list: shown ticked (at zero), never dropped silently.
- A country ticked with no regions in `regions.json`: no regions to unfold; the whole country.
- The pile not published or failing: the bar works (words go into the address), the panel's lists are empty with the page's line saying why.
- A choice made while a search is still downloading: the newer search ends the older (`004` FR-6).
- The same address written twice (Search with nothing changed): the search runs anyway, as the legacy did.

## 7. Out of scope

- The results: the list, the cards, why an offer was left out, more on scroll (`006`).
- Reading a CV and its button (`007`).
- The first page's own content when nothing is asked: what the site is, the latest offers, when the pile was rebuilt (`008`).
- Anything stored: no cookies, no storage of filters (the code is how a visitor keeps them).

## 8. Completion criteria

- FR-1 to FR-17 pass their acceptance tests; `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` and `pnpm test:e2e` (mobile, tablet, desktop, axe light and dark) are green.
- `004-offer-pile`'s public entry gives what the panel reads (the pile's index, catalogues and regions), changed in step with this feature.

## 9. Open questions

- None. (2026-12-02: 005 builds the search page and its bar at `/[locale]`; the CV button waits for 007; a choice is searched as the legacy did; for planning, a feature may import another feature's `index.ts`, so the page uses `@/features/offer-pile`.)
