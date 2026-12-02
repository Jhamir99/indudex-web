# Plan: Offer pile

Implements `spec.md` (FR-1 to FR-16). Status: approved (2026-12-02). A port of the legacy's search (`web/app/features/search/{usePile,useSearch,view,hash}.ts`, `app/lib/{shards,search,query,gates,word-index,distance,work-modes,contract,offer-text,name-key,areas,time}.ts` at `26dba50`) and of Argus v1.11.0's title filter (`server-bot/text.mjs`, `filters.mjs`), with the legacy's tests (`test/{gates,query,search,word-index}.test.mjs` and the shard cases of `builder.test.mjs`).

## 1. Constitution and spec check

- Every behaviour below is in the spec; nothing else is built (no screen: `005`, `006`).
- Logic is tested with Vitest, the legacy's own tests ported first; the comparison with the legacy's code over real files is a task of its own (T013).

## 2. The plate moves to `src/shared/` first

`004` needs the plate's decoder, `CatalogueIds`, the profile and the address hooks; `005` and `007` will too. ESLint's `import/no-restricted-paths` forbids a feature importing another's internals, and `AGENTS.md` says what a second feature needs moves to `src/shared/` then. So T001 moves `src/features/plate/` whole to `src/shared/plate/` with `git mv` (its subfolders, tests and fixtures along; nothing outside it imports it yet), and updates every path that names it: `CLAUDE.md`, `docs/plate-format.md`, `features/003-plate/{plan,tasks}.md`, `scripts/legacy-plates.mts` (the fixture it writes). A commit of its own, no behaviour changed.

## 3. Layout

```
src/shared/plate/                 # 003's code, moved (T001)
src/lib/api/schema.d.ts           # regenerated from indudex-api (T002): /pile, /pile/{version}/…, catalogues
src/features/offer-pile/
  index.ts                        # useOfferPile (the hook) and the state's types: the feature's public entry
  pile/
    read-pile.ts                  # FR-1: GET /pile and the seven catalogues, CatalogueIds; not-published / error
    pile-files.ts                 # every GET of a version's file, through src/lib/api/client.ts
  address/
    search-address.ts             # FR-2: q, r, a, all, co, dbg read (the legacy's hash.ts), the plate's p beside them
    older-plate.ts                # FR-3: a plate with a town moved into q and r, the address written again
  shards/
    shard-files.ts                # FR-5: shardFiles, the trades always, the newest when nothing is named
    load-shards.ts                # FR-6: eight at a time, merged by id, progress, failures
  judge/
    judge.ts                      # FR-7: makeJudge, the ten stages, reason codes
    location.ts                   # FR-8: makeLocation
    order.ts                      # FR-11: sortOffers, newestFirst, splitVia, OLD_DAYS
    contract.ts, work-modes.ts, distance.ts   # the legacy's small rules, copied
  argus/
    text.ts, filters.ts           # FR-9: Argus v1.11.0, copied into TypeScript, MIT notice kept
  words/
    words.ts                      # FR-12: wordsOf, matchesWords, isExpired (FR-10), offer-text, companyToken
    name-key.ts                   # the legacy's nameKey, nameKeys, namesAny
    query.ts                      # FR-13: compileGazetteer, countryNames, readQuery, scopeCountries
    word-index.ts                 # FR-14: holdsWord, offersWithWords, offersNumbered, decodeNumbers
  narrow/
    areas.ts                      # the legacy's NUTS areas (isAreaCode, inAreas, countryOfArea)
    narrow.ts                     # FR-15: regions, posting window, words over a loaded list; counts by stage
  search/
    run-search.ts                 # FR-4 to FR-6, FR-14: one search from the address to its result, numbered
    use-offer-pile.ts             # FR-16: the hook
  test-fixtures/                  # real files, a sample (T003)
```

Each folder stays under 12 files with its tests (`AGENTS.md`). Tests sit next to their modules; the legacy's tests are ported into the same files' tests, each case named as the legacy named it.

## 4. Contracts

- **API:** only `src/lib/api/client.ts` (`api.GET(...)`), typed from `schema.d.ts`: `/pile` (`Pile`), `/pile/{version}/offers/{file}` (`OffersPart`), `/words/{file}` (`WordFile`), `places.json`, `regions.json`, `/catalogues/{file}` (`Catalogue`). The types of offers, the index and the catalogues are the generated ones (`components["schemas"]["Offer"]`…), never hand-written; `pile-files.ts` names them once for the feature.
- **The plate:** `decodePlate`, `encodePlate`, `isEmptyProfile`, `CatalogueIds` from `src/shared/plate/`. `CatalogueIds` is built here from the catalogues (families' ids, countries' `iso`, languages' `code`, degrees' and vetoes' `id`, occupations' `code`), in their order.
- **The address:** read with `useLocationHash` (`src/shared/`); the plate's `p` with `src/shared/plate/address/`. Only FR-3 writes it (replace, as `writePlate` does).
- **The state (FR-16):** `useOfferPile()` → `{ status, progress, offers, via, judged, failed, stages, dropped?, newestOnly, words? }`; reason codes are a union of string literals with their values (e.g. `{ stage: "YEARS", reason: "years-over-cap", years: 5, cap: 3 }`), worded by `006`.

## 5. Porting rules

- **Behaviour, not code, except where copying is the point:** the legacy's modules are rewritten in this repo's style (named types, no `any`), but their rules, lists and order stay the legacy's; long word lists (`CUES`, `LINKS`, `AROUND`, the engineering degrees) are copied by a scratchpad script, never retyped.
- **Argus is copied, not rewritten (FR-9):** `text.mjs` and `filters.mjs` at v1.11.0 become `argus/text.ts` and `argus/filters.ts` with types and imports only, their MIT notice at the top, the version and commit named. Argus's own tests of them, if v1.11.0 has some, are ported; otherwise a test compares the copy with Argus's file over every title of the fixtures (T013).
- **`modern-ahocorasick` 3.3.0** (MIT, no dependencies; the legacy's matcher): installed with pnpm and imported dynamically by `query.ts`, so it loads only when words are typed (spec §5).
- **Dates:** "today" and "now" come in as arguments (the legacy's defaults kept), so tests fix them.
- **`cc: ""`** is read as unknown, like `zz` (spec §6).

## 6. The search, step by step (run-search.ts)

1. The pile (FR-1) read once per page and kept; its version names every request.
2. The address read (FR-2), the plate decoded (FR-3); nothing asked → "nothing asked" (FR-4).
3. The search's key (the legacy's: plate, places read, distance, words or not, regions, words when alone): the same key already done → no download (FR-6).
4. Words alone → the word index (FR-14); else the places read from `q` (FR-13, loading the gazetteer and the matcher), the files (FR-5), the download (FR-6) with first looks, each offer judged once (FR-7 to FR-10), ordered (FR-11).
5. Narrowed without the network (FR-15) whenever `q`'s words, the regions or the window change.
6. Each search takes a number; a step that finds a newer number stops. `no-such-version` on any file → `/pile` again and the search once more.

## 7. Test strategy

- **Unit (Vitest):** each module with the legacy's cases first, then the spec's acceptance cases. The API mocked with `msw` + `openapi-msw` over the generated types; the hook with Testing Library.
- **Fixtures (T003):** from indudex.com's build of 2026-12-02 (fetched politely for indudex-api's measures): its `index.json`, `places.json`, `regions.json`, the seven catalogues, word files, and a sample of offers (about 3,000, from several families and countries: a few files' worth, under 2 MB in all), saved under `test-fixtures/` with a note of where and when they came from. Real titles and employers are public adverts; no file holds a person's data (checked: no e-mail, phone or contact field is in the published offer).
- **Against the legacy's code (T013):** in the scratchpad, the legacy's `makeJudge`, `sortOffers`, `shardFiles`, `readQuery` and Argus's `buildTitleFilter` run (Node, the legacy's checkout with its `argus` dependency) over the fixtures and a set of profiles (every stage exercised); their answers saved as a golden file in `test-fixtures/`; a test holds ours to it.
- **Speed (T014):** the judge and the narrowing bundled with esbuild into a page Playwright opens in Chromium, CPU slowed 4× by DevTools (`Emulation.setCPUThrottlingRate`), over 20,000 offers; a scratchpad script, results in `tasks.md`.
- No e2e: no screen (spec §8).

## 8. Documentation updates

- `CLAUDE.md`: the plate's new place, the feature's layout, `modern-ahocorasick`, the fixtures' origin.
- `MEMORY.md`, `features/README.md` (status), and indudex-api's `MEMORY.md` if the web asks it for anything new.

## 9. Decisions

- 2026-12-02 (owner): the whole engine here; no screen; Argus copied into TypeScript; `q`, `r`, `a`, `all`, `co`, `dbg` read here.
- Plan: the plate moves to `src/shared/plate/` before any new code. Why: ESLint and `AGENTS.md` forbid a feature importing another's internals, and three features use it.
- Plan: real fixtures from indudex.com's own published files, a sample. Why: the matching must equal the legacy's on real offers, and the rewrite's processor has no build yet.
- Plan: the comparison with the legacy runs the legacy's code itself, not hand-written expectations. Why: as in the scrapper's golden sets, it catches what a reading of the code misses.
