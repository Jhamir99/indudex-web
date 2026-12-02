# Plan: Filters

Implements `spec.md` (FR-1 to FR-17). Status: approved (2026-12-02). A port of the legacy's search page, bar and panel (`web/app/features/search/{SearchPage.tsx,hash.ts,filters/*}`, `web/app/components/places/*`, `app/lib/{areas,area-lists}.ts` and `test/areas.test.mjs` at `26dba50`) onto `004-offer-pile`'s engine, with this repo's UI (shadcn/ui on Base UI, Tailwind v4, the legacy's look carried by the tokens of `002-site-shell`).

## 1. Constitution and spec check

- Only the spec's behaviour; no results list (006), no CV button (007), no first-page content (008).
- Logic tested with Vitest and Testing Library; the page with Playwright on mobile, tablet and desktop, axe in light and dark (`AGENTS.md`: every new screen gets an e2e check).

## 2. Features talk through their public entry (T001)

Decided by the owner (2026-12-02): a feature may import another feature's `index.ts`, never a file inside it. `eslint.config.mjs`'s `import/no-restricted-paths` zones gain that exception (each feature's zone excepts the other features' `index.ts`), a test file proves an inner import still fails and an `index.ts` import passes, and `AGENTS.md` ("Features") says so. A commit of its own, before any code of this feature.

## 3. What 004 gives (T002)

`src/features/offer-pile/index.ts` grows, in step with this feature (spec §8):

- `useOfferPile(locale)` also returns `pile`: the loaded pile (`version`, `index`, `catalogues`, `ids`) and its `regions` (`readPile` reads `regions.json` too; a failure is an empty list, as the legacy treated an older pile without it).
- The address helpers the bar and the panel write with: `readSearchAddress`, `hashOf`, `RADIUS`, `DISTANCES`, `replaceHash`, and a new `pushHash` (a search the visitor asks for adds one history entry, FR-2; it fires `hashchange` as `replaceHash` does).
- The types the panel names: `LoadedPile`, `Regions`, `Catalogues`.

## 4. Layout

```
src/features/filters/
  index.ts                     # SearchPage
  search-page.tsx              # "use client": useOfferPile(locale), the bar, the panel, the status line (FR-1)
  status-line.tsx              # what the search is doing, until 006 (FR-1)
  bar/
    search-bar.tsx             # the words, Search, the note under the bar (FR-2, FR-3)
    distance-pill.tsx          # 25/50/100/200 km when a town is read (FR-4)
    use-bar.ts                 # typing (replace), Search (push), a pasted plate, the 400 ms re-search
  panel/
    filter-panel.tsx           # the panel: code row, Clear, the sections in one or two columns (FR-5)
    section.tsx                # a folding section that says what it has set (Base UI Collapsible)
    summaries.ts               # what each section says and which are set (the Filters count)
    use-filters.ts             # what the panel holds: the profile, the area ticks, pending; from the address (FR-15, FR-16)
    code-row.tsx               # the code, Copy, typed over (FR-14)
  places/
    area-lists.ts              # the legacy's area lists, ticks and codes (areaListsOf, ticksOf, codesOf, ticksFrom, codesFrom)
    places-section.tsx         # countries, Remote, regions and provinces, the search box (FR-6)
  occupations/
    family-lists.ts            # families by group, the fullest first in the countries ticked; specialties (FR-7)
    occupations-section.tsx
  choices/
    experience-section.tsx     # level and years (FR-8)
    tick-list-section.tsx      # languages and degrees, one component (FR-9)
    words-box.tsx              # title includes / excludes (FR-10)
    posted-section.tsx, mode-contract-section.tsx, pay-section.tsx   # FR-11 to FR-13
  labels.ts                    # a catalogue entry's label in the page's language, English when it has none (FR-17)
src/app/[locale]/page.tsx      # imports SearchPage (the placeholder home page goes)
e2e/search-page.spec.ts        # FR-1 to FR-17 end to end, the API mocked with page.route over 004's fixtures
```

Folders stay under 12 files with their tests.

## 5. UI

- **Components:** shadcn/ui (`base-nova`, Base UI) added with `pnpm dlx shadcn@latest add` into `src/shared/ui/` as needed: `checkbox`, `input`, `collapsible`, `toggle-group` (level, posted, modes, distance), `label`; restyled only through the existing tokens. Icons from `lucide-react` (copy, check, chevron, search).
- **Layout:** mobile-first; the panel one column, two from `md` (768 px, the legacy's 761 px); sections' long lists (countries, families) scroll inside a bounded box; 44 px targets on mobile (`min-h-11`), 36 px from `md`.
- **Accessibility:** the Filters button `aria-expanded`/`aria-controls`; each section a Collapsible with its summary inside the trigger's name; the copy note and the status line `role="status"`; focus stays on the control just used when the panel redraws (the legacy kept the panel mounted while open: 004's searches never unmount it).
- **Copy:** `messages/en.json` first (namespaces `SearchPage`, `Filters`), then `es` and `ca`, from the legacy's own translations where they exist (`app/lib/{es,ca}.js`), so the words stay the ones visitors know.

## 6. Behaviour, step by step

- **The panel's state (`use-filters.ts`):** the legacy's `useFilters`: `choose` (a family unticked drops its specialties; the panel never sets a town, `highest` or `vetoes`), `reset` from the address, `clear`, the area ticks per country, `pending`. The code is `encodePlate(profile, ids)` (empty profile: no code).
- **From the address (FR-16):** `search-page.tsx` follows `useLocationHash`; when the hash changes and the panel did not write it, the panel and the bar are reset from it (the legacy's `resetPanel`).
- **When searched (FR-15):** closing the panel, Search, or (results on screen: `004`'s state `done` with offers) 400 ms after the last change: the panel's `p` and `a` written with `replaceHash`; Search with `pushHash`.
- **The bar (FR-2 to FR-4):** typing writes `q` with `replaceHash`; when the result is words-only or the newest, the search is asked again 400 ms after the last key (the hash already holds `q`: `004` reads it); a paste that reads as a plate (`plateFromPasted`, `003`) sets `p` and empties the bar; the pill shows when the state's reading has towns.

## 7. Test strategy

- **Unit:** `area-lists.ts` with the legacy's `test/areas.test.mjs` cases ported, then over the real `regions.json` (004's fixtures); `family-lists.ts` over the real index and catalogues; `summaries.ts`; `use-filters.ts` (choose, clear, reset, specialties dropped) and `use-bar.ts` with Testing Library and fake timers (the 400 ms rules); each section rendered with Testing Library (labels, ticks into the plate).
- **e2e (`e2e/search-page.spec.ts`):** Playwright intercepts `http://localhost:4000/*` with `page.route`, answering from `src/features/offer-pile/test-fixtures/`; per size: the page in `/en`, `/es`, `/cat`; a search typed; the pill after "Girona"; the panel opened, a country and a family ticked, closed, the address holding `p`; Back after two searches; a pasted legacy plate; Copy (clipboard permission granted); axe with the panel open in light and dark.

## 8. Documentation updates

- `AGENTS.md` (features may import another's `index.ts`), `CLAUDE.md` (the search page, the filters' layout, the new shadcn components), `MEMORY.md`, `features/README.md`.

## 9. Decisions

- 2026-12-02 (owner): 005 builds the search page at `/[locale]` with its bar; the CV button waits for 007; a choice is searched as the legacy did; a feature may import another feature's `index.ts`.
- Plan: a search the visitor asks for adds a history entry, a tick or a key does not. Why: the legacy did so (Back returns to the previous search), and `003-plate`'s rule (no entry per change of the profile) still holds for the ticks.
- Plan: the legacy's translations reused for the copy. Why: visitors of indudex.com know those words, and they were already reviewed in Spanish and Catalan.
