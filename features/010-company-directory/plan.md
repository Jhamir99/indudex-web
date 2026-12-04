# Plan: Company directory

Implements `spec.md` (FR-1 to FR-11; FR-12 and FR-13 are done: indudex-api `005-company-directory`, PR #3; indudex-scrapper `020-published-activities`, PR #8). Status: approved (2026-12-04). A port of the legacy's Index (`web/app/features/directory/*`, `app/lib/{index-search,company-card,company-key}.ts`, their tests `test/{index-search,company-cards}.test.mjs` and `web/tests/unit/directory.test.ts`, at `847ee526`) onto this repo's search engine (`004`), place lists (`005`) and card (`006`).

## 1. Constitution and spec check

- Only the spec's behaviour; no logos, no page per employer, no search on the server.
- The legacy's rules (search, rows, the card's model) ported with their tests first; the page with Playwright on three sizes, axe in light and dark with a panel open.

## 2. Where it goes

```
src/features/directory/
  index.ts                     # DirectoryPage
  directory-page.tsx           # the controls, the status line, the list, Show earlier/more, the panel
  data/
    use-directory-data.ts      # the pile (004's readPile), then companies.json, then each country's register in the background
    directory-files.ts         # the requests: companies.json, companies/<cc>.json, cards/<n>.json, catalogues/activities.json (src/lib/api/client.ts)
    address.ts                 # #countries, #companies/<cc,cc>/<areas>, #employer/<name>: read and written
  rows/
    companies.ts               # the legacy's companies.ts: rows worked out when first read (place text, search forms)
    index-search.ts            # the legacy's app/lib/index-search.ts (readSearch over 004's readQuery, holds, rank, findEmployers)
    list.ts                    # the legacy's list.ts: listFor(view, sort, query, places)
    card-key.ts                # cardKey, cardFile (the legacy's company-key.ts, over 004's companyKey and bucketOf)
  panel/
    card-model.ts              # the legacy's company-card.ts: cardModel, seeksOf, activityName, sizeText
    company-panel.tsx          # the panel's content
    panel-layer.tsx            # the popover beside the row (md up) or the bottom sheet (phone); focus and closing
    use-company-panel.ts       # one panel at a time; the card file read ahead (pointer near, touch, keyboard focus)
  test-fixtures/               # a slice of real files (README says how)
src/shared/places/             # moved from 005: area-lists.ts, and the place picker drawn by 005's panel and 010's page
src/shared/ui/popover.tsx, sheet.tsx   # shadcn (base-nova) components
src/app/[locale]/directory/page.tsx
e2e/directory.spec.ts
```

- **A feature of its own**, `directory`, drawn by the route. What it needs from `004` comes through `offer-pile/index.ts`, which gains `readPile` (the pile without starting a search), `readQuery`, `compileGazetteer`, `countryNames`, `companyKey`, `nameKey` and `bucketOf`: the legacy's Index read the same rules as the search.
- **Places, shared.** `005`'s `places/area-lists.ts` moves to `src/shared/places/` with `git mv` (its tests along), and the country and area ticks of `places-section.tsx` become a `PlacePicker` there taking ticks and callbacks; `005`'s panel and `010`'s page both draw it, as the legacy's `components/places/PlacePicker.tsx` served both. A commit of its own, no behaviour changed (`005`'s tests the check).
- **The card's key.** `cardKey(name, country)` and `cardFile(key)` (`bucketOf(key, 512)`) as the legacy's, which the processor files the cards by; a test holds three keys to the files the processor wrote them in (from the fixtures).

## 3. Data and address

- **Order** (FR-6): `readPile()` (index, catalogues, regions) draws the countries; `companies.json` is asked for at once and waited for after; each country's register (`index.counts`' `local` says which have one) in the background, one at a time; `activities.json` and a card file when a panel is about to open. Each file once per version, a failure forgotten so Try again asks again.
- **Rows** (FR-3, NFR speed): the legacy's way: a row's place text and search forms worked out the first time something reads it and kept on the row; a list draws 200.
- **Address** (FR-5, FR-9): `#countries` (the default), `#companies[/<cc,cc>[/<areas>]]`, `#employer/<name>`; written with `replaceState` on a tick or a view, read on load and on Back; `useLocationHash` (shared) follows it.
- **The schema, not the legacy's files.** The web reads our processor's shape (`PublishedCompanies` v2 without `more`; a card's town always with its country), as the API's `005` T003 found indudex.com's legacy files differ.

## 4. The panel (FR-7, FR-8)

- shadcn's `popover` and `sheet` (base-nova, on Base UI) added to `src/shared/ui/`. From `md`: a Popover anchored to the row (Base UI places it under or over, flipping to fit); on a phone: a Sheet from the bottom. Either is a dialog named by the company's name, the focus on the name when it opens and back on the row when it closes; Escape, a press outside, the row again or the close button shut it.
- **Read ahead**: `pointerenter` within the row, `touchstart`, `focus`: the card file and `activities.json` asked for, so the panel opens whole; the row shows it is pressed until then.
- **The model**: the legacy's `cardModel` (count, here, whose, seeks with shares, facts: where, pay, work mode, sector, size, register; all, away; notes), its words from messages. "See its offers" opens the search page for that employer (the legacy's `#q=` with the company's name and the places chosen); the careers page or website in a new tab, `noopener noreferrer`.

## 5. Around the Index

- `006`'s `card/meta-line.tsx`: the employer becomes a `Link` to `/directory#employer/<encoded name>` (FR-9).
- `009`'s privacy and contact pages gain the Index's lines (FR-10), messages from the legacy's translations.
- `nav-items.ts`: "Index" first, at every width (FR-1); site-shell's e2e keeps the menu on one line at 320 px.

## 6. Words

- A `Directory` namespace: the page's, the status lines', the panel's (the legacy's `app/lib/{es,ca}.ts` hold every line), ICU plurals for counts, `Intl.ListFormat` for the countries named.

## 7. Test strategy

- **Unit:** `index-search` (the legacy's `test/index-search.test.mjs`); `list` and `companies` (the legacy's `web/tests/unit/directory.test.ts`); `card-model` (the panel's cases of `test/company-cards.test.mjs`); `card-key` (keys to files, against the fixtures); `address` (each form read and written back); `use-directory-data` with msw (the order, the registers one by one, a failure and Try again); the panel's layer (popover from `md`, sheet on a phone, focus in and back, Escape); the page in Spanish (views, order, search's status line, places, Show more, the employer address).
- **e2e (`e2e/directory.spec.ts`):** `serveApi` answers the directory's files from the fixtures; per size: the countries, a country opening its search; the companies, search, order, a place ticked and its address; a panel opened and closed by keyboard; an offer's employer opening its panel; Show more by scrolling; `/es` and `/cat`; no horizontal scroll at 360 px; axe light and dark with a panel open.
- **Measure:** typing in the search box over the whole real directory and Norway's register, with the CPU slowed four times: the longest task after the pause recorded (spec: within a frame on a mid-range phone; over 200 ms, the matching moves into a Web Worker, as 007 did).

## 8. Documentation updates

- `CLAUDE.md` (the feature, `src/shared/places/`, the panel's layer), `MEMORY.md`, `features/README.md` (done).

## 9. Decisions

- 2026-12-04 (owner): all of the legacy's Index; the employer's link; popover and sheet; the API's directory as its 005; the activities published.
- Plan: the place lists and picker move to `src/shared/places/`. Why: two features draw them now (AGENTS.md: what two features use goes to shared), as the legacy shared its PlacePicker.
- Plan: `004` exports its query reading, keys and pile reading instead of the Index copying them. Why: the Index searches names as the search page reads words, and files cards by the processor's keys: one copy each.
- Plan: the legacy's rules and their tests ported first, the page last. Why: the Index is the largest port yet; its rules are settled and tested.
