# Tasks: Offer pile

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency and have a verifiable "Done when". Every task ends with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` green, run with `&&` and no pipe. "Legacy case" means a case of the legacy's own test for that module.

**Depends:** `003-plate` (done); indudex-api `002-published-dataset` and `003-catalogues` (done).

## Part A — Ground

- [x] **T001 — The plate, shared** · FR: — · Depends: —
      Done when: `src/features/plate/` is `src/shared/plate/` (moved with `git mv`, tests and fixtures along); every test passes unchanged in what it checks; ESLint's boundaries pass; `CLAUDE.md`, `docs/plate-format.md`, `features/003-plate/{plan,tasks}.md` and `scripts/legacy-plates.mts` name the new paths. A commit of its own.
      2026-12-02: done. `git mv src/features/plate src/shared/plate`; nothing outside it imported it. Paths updated in `.prettierignore`, `CLAUDE.md`, `docs/plate-format.md`, `scripts/legacy-plates.mts`, and a note at the top of `features/003-plate/{plan,tasks}.md`. 410 tests pass.
- [x] **T002 — The API's types** · FR: FR-1, FR-16 · Depends: —
      Done when: `pnpm api:types` against indudex-api (`pnpm dev` there) regenerates `src/lib/api/schema.d.ts` with `/pile`, `/pile/status`, the version's files and the catalogues; `pile-files.ts` names the generated types the feature uses (offer, index, catalogues, word files) and wraps each GET; a test with `openapi-msw` answers one of each.
      2026-12-02: done. `schema.d.ts` regenerated from indudex-api at `d347755` (its `pnpm dev`): `/pile`, `/pile/status`, the version's six routes and `/catalogues/{file}`, every schema named. `pile-files.ts` names the generated types and wraps each GET (`PileRequestError` with the status and the API's reason; `isVersionGone`). Found: openapi-fetch keeps the `fetch` of when the client was made, so msw (installed later, in a test) never saw the requests; `src/lib/api/client.ts` now looks `fetch` up at each call.
- [x] **T003 — Real fixtures** · FR: — · Depends: T002
      Done when: `src/features/offer-pile/test-fixtures/` holds, from indudex.com's build of 2026-12-02: `index.json`, `places.json`, `regions.json`, the seven catalogues, word files, and a sample of about 3,000 offers from several families and countries (under 2 MB in all), with a `README.md` saying where, when and how they were taken; a test reads each through the generated types; checked that no field holds contact data.
      2026-12-02: done, with two changes to the task. The sample is 1,357 real offers, not about 3,000: `offers/latest.json` whole (500, 38 families, 23 countries), the first 500 of `offers/7233-be-1.json` (one family, one country) and the word index's block `o-0.json` (357). The fixtures weigh 3.1 MB, not under 2 MB: `places.json` alone is 1.4 MB (the 431 KB seen at download was its compressed transfer), and it is kept whole, since the tests of places read the real gazetteer and a trimmed one would change which names are ambiguous. Two adjustments, said in `test-fixtures/README.md`: the catalogues' legacy `_about` becomes an `about` header, and the index's `words.dir` is `words`. No e-mail or phone in any offer (a test keeps it so). `test-fixtures.ts` reads them; the folder is in `.prettierignore`.
- [x] **T004 — Argus's title filter** · FR: FR-9 · Depends: —
      Done when: `argus/text.ts` and `argus/filters.ts` are Argus v1.11.0's `text.mjs` and `filters.mjs` with types and imports only, the MIT notice and the version's commit at the top; Argus's own tests of them (if any at v1.11.0) pass on the copy; `buildTitleFilter` and `fold` give the same answers as Argus's files for the legacy's title cases.

      2026-12-02: done. `argus/text.ts` and `argus/filters.ts` are Argus v1.11.0's files (tag commit `f0585cc`) with types only, the MIT notice at the top, in Argus's own layout (the folder is in `.prettierignore`, so a newer Argus can be compared). Argus's suite (`test-filter.mjs`) tests its own config (`portals.yml`) for the most part; its two cases on inline lists (acronyms whole, a place is not a field) are ported, with fold and negatives. Compared with Argus's original files in the scratchpad over every title of the fixtures (1,357 offers, their titles in up to four languages) and 8 lists (no lists, roles only, the four levels' negatives, an `unless` term): 39,864 verdicts and explanations, 0 differences, 9,037 passing.

## Part B — The engine

- [x] **T005 — Small rules and words** · FR: FR-10, FR-12 · Depends: T003, T004
      Done when: `distance.ts`, `work-modes.ts`, `contract.ts`, `name-key.ts`, `words/words.ts` (`wordsOf`, `matchesWords`, `isExpired`, offer text, `companyToken`) and `holdsWord` are ported; the legacy's `test/search.test.mjs` passes ported; expiry tested with yesterday, today and tomorrow.
      2026-12-02: done. `judge/{distance,work-modes,contract}.ts`, `words/{name-key,company-key,words}.ts` (`holdsWord` lives in `words.ts`, which the word index will import). `company-key.ts`'s 69 legal forms and 8 leading ones copied from the legacy by a script, counted against its list (the first extraction caught a comment's apostrophes: the count check found it). Only what the search uses is ported: the card's words of `contract.ts` and the Index's helpers of `company-key.ts` are `006`'s and `010`'s. The legacy's `search.test.mjs` cases of words and expiry pass; its order cases go with T007.
- [x] **T006 — Location and the judge** · FR: FR-7, FR-8 · Depends: T005
      Done when: `judge/location.ts` and `judge/judge.ts` give each stage in the legacy's order with a reason code and its values; the legacy's `test/gates.test.mjs` passes ported (the words a visitor reads left to `006`: the tests check the codes); Vigo's three cases, a campaign's town and "Zurich Insurance" pass; `cc: ""` is read as unknown.
      2026-12-02: done. `judge/location.ts` (`makeLocation`, `Whereabouts`) and `judge/judge.ts` (`makeJudge(search, seniority)`, `Verdict`, `Stop`): each stage gives a reason code with its values (`blocked-word` with the word, `years-over-cap` with the years and the cap, `language-not-spoken` with the languages…); Argus's three English explanations are read into `no-field-word`, `field-word-in-place` and `blocked-word`. The legacy's place in the plate is not read here: FR-3 moves it into the typed towns, so the judge takes towns from `Whereabouts` only. An unknown country is `zz` or `""`. The legacy's `gates.test.mjs` cases of the judge and places pass, with the reasons as codes, plus Vigo's three cases, a campaign's town, "Zurich Insurance", remote alone and temporary contracts.
- [x] **T007 — The order** · FR: FR-11 · Depends: T005
      Done when: `sortOffers`, `newestFirst`, `splitVia` and `OLD_DAYS` are ported with the legacy's cases; the same offers in any arrival order give the same list.
      2026-12-02: done. `judge/order.ts`: `sortOffers`, `newestFirst`, `splitVia`, `OLD_DAYS`, `dayBefore` (the legacy's `time.ts`). An unknown country (`zz`, or the legacy's `""`) sorts after remote work, as the legacy's empty one did; the legacy ranked `zz` among the other countries only because its pile never wrote it. The legacy's cases pass, and 500 real offers give the same list in any arrival order.
- [ ] **T008 — Places in the words** · FR: FR-13 · Depends: T005
      Done when: `modern-ahocorasick` 3.3.0 is installed (pnpm) and imported only by `query.ts`, dynamically; `compileGazetteer`, `countryNames`, `readQuery` and `scopeCountries` pass the legacy's `test/query.test.mjs` ported, and its cases over the real `places.json` fixture ("Bergen, Norway", "Orange", "cerca de Vigo", "Valencia").
- [ ] **T009 — The word index** · FR: FR-14 · Depends: T005, T002
      Done when: `offersWithWords` and `offersNumbered` read the version's word files through `pile-files.ts`; the legacy's `test/word-index.test.mjs` passes ported; with `msw` and the real word files, only the files of the words typed are asked, and the next page asks only its blocks.

## Part C — The search

- [ ] **T010 — The pile, the address and the plate** · FR: FR-1 to FR-4 · Depends: T001, T002
      Done when: `read-pile.ts` reads `/pile` and the seven catalogues once and builds `CatalogueIds` equal to `test-fixtures/catalogue-ids.json`'s positions; 404 and errors give their states; `search-address.ts` reads `q`, `r`, `a`, `all`, `co`, `dbg` with the legacy's `hash.ts` cases; `older-plate.ts` moves a town into `q` and `r` and writes the address with `replace`; an empty address gives "nothing asked".
- [ ] **T011 — Files and their download** · FR: FR-5, FR-6 · Depends: T008, T010
      Done when: `shardFiles` passes the legacy's cases of `builder.test.mjs` and the real index's cases of the spec (one family in one country, all families, remote alone, nothing named, a town near a border via `scopeCountries`); `loadShards` asks eight at a time, merges by id, reports progress and failures (tested with `msw`).
- [ ] **T012 — The search and the hook** · FR: FR-6, FR-14 to FR-16 · Depends: T006, T007, T009, T011
      Done when: `run-search.ts` runs a search from the address to its result as plan §6 says, with first looks no closer than 0.8 s, a newer search ending an older one, the same key not downloaded again, and `no-such-version` followed once; `narrow.ts` narrows by regions, posting window and words without a request; `useOfferPile` gives each state of FR-16 (hook tests over `msw`); `index.ts` exports only the hook and the state's types.

## Part D — Proof and close

- [ ] **T013 — Against the legacy's code** · FR: FR-5, FR-7, FR-9, FR-11, FR-13 · Depends: T012
      Done when: a scratchpad script runs the legacy's `makeJudge`, `sortOffers`, `shardFiles`, `readQuery` and Argus's `buildTitleFilter` (the legacy's checkout at `26dba50`, its `argus` dependency) over the fixtures and a set of profiles that exercises every stage, and writes their answers to `test-fixtures/legacy-golden.json`; a test holds ours to it, offer by offer; the counts (profiles, offers, verdicts compared) and any difference explained are recorded here.
- [ ] **T014 — Speed and close** · FR: all · Depends: T013
      Done when: judging 20,000 offers and re-filtering words over them are measured in Chromium with the CPU slowed 4× (plan §7) and are under 200 ms and 50 ms; recorded here; `CLAUDE.md`, `MEMORY.md` and `features/README.md` (done) are updated.
