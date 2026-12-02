# Spec: Offer pile

Status: approved (2026-12-02). Written from the outline, the legacy's search (`web/app/features/search/{usePile,useSearch,view,hash}.ts` and `app/lib/{shards,search,query,gates,word-index,distance,work-modes,contract,offer-text,name-key}.ts` at `26dba50`, with their tests in `test/{gates,query,search,word-index,builder}.test.mjs`), Argus v1.11.0's title filter, indudex-api's `002-published-dataset` and `003-catalogues`, and the owner's answers of 2026-12-02: the whole search engine is in this feature (the pile's files, the judge, the order, the words read for places, the word index's search); it has no screen (`005` and `006` build them on it); Argus's title filter is copied into TypeScript; and the search's other parts of the address (`q`, `r`, `a`, `all`, `co`, `dbg`) are read here, with the legacy's names.

## 1. Context and goal

The browser downloads only the parts of the pile a search names and judges every offer itself, so the profile never reaches a server (`AGENTS.md`). indudex-api serves the pile by version: `GET /pile` gives the current version and its index, then `GET /pile/{version}/…` its files (offers by family and country, the newest offers, the word index, the towns and regions in use) and its catalogues, each cached for good. The plate (`003-plate`) turns the address's `p` into a profile, given the catalogues' ids.

The legacy did this in one hook (`useSearch.ts`) over shared modules: which parts of the pile a search needs (`shards.ts`), a judge that says for each offer whether it reaches the list and, if not, at which stage and why (`gates.ts`, with Argus's title filter), the list's order, the words typed read for towns and countries (`query.ts`, Aho–Corasick over the towns in use), and a search over the whole pile's word index when only words are typed (`word-index.ts`). Region, posting date and words then narrow what was downloaded without the network (`view.ts`).

**Goal:** from the address after `#` (the plate and the search's other parts), get the offers of the current pile that match, in the legacy's order, with why the others were left out, as state a screen can draw while the download runs.

**Why:** the filters (`005`), the result list (`006`), the CV reader (`007`) and the first page (`008`) all show or change this search. The matching must be the legacy's, so a plate gives the same offers here as on indudex.com.

## 2. Users

- **Visitor** (through the screens of `005` and `006`): opens a link or types a search and sees the offers that match, quickly, on a phone.
- **The other features**: read the search's state and write the address's parts; they never fetch the pile themselves.

## 3. User stories

- As a visitor, I want a link with my plate to show the same offers it shows on indudex.com.
- As a visitor on a phone, I want to see the first offers while the rest is still downloading, and only the parts of Europe I asked for to be downloaded.
- As a visitor, I want to type "PLC Girona" and get PLC offers around Girona, and "Bergen, Norway" not to bring the Dutch Bergen.
- As a visitor, I want to type words alone and have them searched across the whole pile, not only the newest offers.
- As a visitor, I want to know why an offer I expected was left out.
- As a visitor, I never want an expired offer.

## 4. Functional requirements

### Part A — The pile and the address

**FR-1 — The current pile.**
When a page that searches opens, the system shall read `GET /pile` once (the version and its index) and the catalogues of that version (`families`, `occupations`, `countries`, `languages`, `degrees`, `seniority`, `vetoes`), and build from them the catalogues' ids the plate needs (`CatalogueIds`). A 404 is "no pile published yet"; any other failure is an error the screen can offer to retry. Every later request of the page names that version.
_Acceptance:_ Tests with the API mocked (`msw`): the index and the seven catalogues read once; `CatalogueIds` equal to the processor's positions (`test-fixtures/catalogue-ids.json`); 404 gives the "not published" state, a 503 or a cut answer the error state.

**FR-2 — The search's parts of the address.**
The system shall read, beside the plate's `p`: `q` (the words typed, trimmed), `r` (the distance in km around the towns typed: 25, 50, 100 or 200; anything else is 100), `a` (regions or provinces, NUTS codes, kept only when in a country the profile chose), `all` (the newest offers were asked for with nothing set), `co` (the words are a company's name), and `dbg` (show why each offer was left out). It reads them again whenever the address after `#` changes.
_Acceptance:_ Tests on the legacy's examples of `hash.ts`: each part read, defaults, `r=30` read as 100, a region outside the chosen countries dropped; the same address under `/en`, `/es` and `/cat` gives the same search.

**FR-3 — The plate decoded.**
The system shall decode `p` with the catalogues' ids (`003-plate`). An unreadable plate gives an "unreadable plate" state and no search. A plate with a town (from before the search bar read places) moves the town into `q` and its distance into `r`, and the address is written again without it (replacing the entry, not adding one), as the legacy did.
_Acceptance:_ Tests: a valid plate gives its profile; a changed character gives the unreadable state; a version-5 plate with a town gives `q` with the town's name, `r` with its distance, and `p` without the town.

**FR-4 — No search.**
With an empty profile, no words and no `all`, the system shall not search: the state says so (the first page shows its own content, `008`).
_Acceptance:_ A test: an empty address downloads nothing and gives the "nothing asked" state.

### Part B — Which parts of the pile

**FR-5 — The parts a search needs.**
The system shall download only the files the search names, as the legacy's `shardFiles` chose them: for each family chosen (all families when none is), the files of each country chosen; remote work's (`xx`) when remote is allowed, alone when only remote is chosen; the offers whose country is unknown only when no country is chosen; the skilled trades' families in every search (the legacy's `SHOW_TRADES`); and with no family, no country, no place and no remote named, the newest offers (`latest` parts, the trades' newest included) instead of the whole pile. The countries a search reaches also include those of the towns with offers within `r` km of a town typed (Vigo at 50 km reaches Portugal), and the countries typed.
_Acceptance:_ The legacy's tests of `shardFiles` and `scopeCountries` pass ported; tests over a real index (indudex.com's, saved as a fixture) for: one family in one country, all families in one country, remote alone, nothing named, a town near a border.

**FR-6 — Downloading them.**
The system shall download the files eight at a time, merging an offer found in two files into one (its families joined), report progress (files done of total), and keep going when a file fails, reporting which ones did. While files are still coming it shall give a first look at what has arrived at most every 0.8 s, each offer judged once; the last look judges them all again. A newer search stops an older one at its next step; the same search already done is not downloaded again. A 404 `no-such-version` (the processor moved on and the version was removed) reads `/pile` again and runs the search once more on the new version.
_Acceptance:_ Tests with `msw`: eight requests at most at once; an offer in two files kept once with both families; a failed file reported and the rest shown; first looks no closer than 0.8 s; a second search started mid-download ends the first without its result being shown; a removed version followed once.

### Part C — The judge

**FR-7 — The stages, in the legacy's order.**
For each offer, the system shall say whether it reaches the list and, if not, the stage that stopped it and why (a reason code with its values; the words a visitor reads are `006`'s), in the legacy's order:

1. **Family**: in one of the families chosen; with specialties chosen in a family, naming one of them.
2. **Title**: Argus's title filter over the title and place, with the roles as positive words and, as negative ones, the visitor's own words to avoid plus the words of the level chosen (`seniority`); the ready-made deal-breaker chips an older plate may carry are read but not applied (the legacy's rule).
3. **Place** (FR-8).
4. **Work mode**: with modes chosen, an offer that states one of them; one that states none stays only when on-site is chosen.
5. **Pay stated**: when only offers that state pay are wanted, one that states none is left out.
6. **Contract**: when temporary contracts are hidden, the kinds the legacy counts as temporary; an offer that states no contract stays.
7. **Minimum pay**: an offer whose yearly pay in euros (`pa`) stays under the minimum is left out; a range that reaches it, and an offer that states no pay, stay.
8. **Years**: an offer asking more years than the visitor's cap (the least it asks, else the most) is left out.
9. **Degree**: only when the visitor listed degrees and the offer names some; any engineering degree satisfies "an engineering degree".
10. **Language**: only when the visitor listed languages and the offer names some; every language named must be one listed.

_Acceptance:_ The legacy's `test/gates.test.mjs` passes ported (each stage, its order and its reasons); for a set of profiles over real shards (indudex.com's, saved as fixtures), every offer gets the same verdict and stage as the legacy's `makeJudge` gives (run in the scratchpad against the legacy's code).

**FR-8 — Where an offer must be.**
An offer is in place when it is within `r` km of a town typed (its own position, or any of a campaign's towns), or when its title, employer or place names a place typed. Otherwise: with no country and no town, it is in place unless only remote work was chosen and it is not remote; a remote offer only when remote is allowed; an offer whose country is unknown stays; a town typed narrows its own country to the land around it (Spain and Vigo is the land around Vigo; France and Vigo is all of France and the land around Vigo); else its country must be one chosen or typed.
_Acceptance:_ The legacy's tests of `makeLocation` pass ported, with Vigo's three cases, a campaign's other town, and a company named like a town ("Zurich Insurance").

**FR-9 — The title filter.**
The title filter shall be Argus v1.11.0's (`server-bot/text.mjs` and `filters.mjs`, MIT), copied into TypeScript with only types and imports added and its notice kept, so its verdicts and explanations are Argus's.
_Acceptance:_ Argus's own tests of those two modules pass on the copy; for every title of the real shard fixtures and a set of positive and negative lists, the copy and Argus's file give the same verdict and explanation.

**FR-10 — Expired offers hidden.**
An offer whose last day (`x`) is before today shall never be shown, whatever the search; it is not counted among the matches.
_Acceptance:_ A test with yesterday, today and tomorrow as last days.

**FR-11 — The order.**
The offers kept shall be in the legacy's order: the visitor's countries in the order chosen, then the others, remote work and then unknown countries last; newest first inside each group; offers of the same day by id; an offer posted more than 182 days ago after all the others. With no filter at all (the newest offers), newest first. The offers read through an intermediary (a source the index marks `via`) are given apart, after the employers' own.
_Acceptance:_ The legacy's tests of `sortOffers`, `newestFirst` and `splitVia` pass ported; the order is the same whichever file arrived first.

### Part D — Words and places typed

**FR-12 — Words.**
The words of `q` shall be read as the legacy's `wordsOf` reads them (folded, at most 8, two letters at least, each once), and an offer matches when every word appears in its title in any language, employer, town (any of a campaign's), place or country's name, a short word whole; with `co`, the words are a company's key and must be the offer's employer's.
_Acceptance:_ The legacy's `test/search.test.mjs` passes ported.

**FR-13 — Places in the words.**
When words are typed, the system shall read the towns and countries they name (the legacy's `readQuery`), with the version's towns in use (`places.json`) and the countries under every name the catalogue and the browser's `Intl` give them in the site's languages, loaded only then: the longest name first, two towns of one name both kept unless a country follows ("Bergen, Norway"), a name the pile mostly uses as a word ("Orange") a town only after a cue word ("in", "cerca de", "bei"), and the words that go with a place ("y", "cerca de", "y alrededores") taken with it. The places read narrow the search (FR-5, FR-8); the words left are matched (FR-12).
_Acceptance:_ The legacy's `test/query.test.mjs` passes ported, over the real `places.json` fixture.

**FR-14 — Words alone, over the whole pile.**
When only words are typed (no filter, no place), the system shall find the offers holding them in the whole pile through the word index (the version's `words/` files: the pieces, pairs and countries a word needs, the smallest file of a word's pieces), then download the offers a page at a time (its blocks), the employers' own before the intermediaries', expired ones dropped and counted. The total is the index's count, not the page's.
_Acceptance:_ The legacy's `test/word-index.test.mjs` passes ported; with `msw` and real word files: the files asked are only those of the words typed; the next page downloads only its blocks.

**FR-15 — Narrowing without the network.**
After a download, the regions chosen (`a`), the posting window (by the day posted, else the day the offer was first seen, `fs`; an offer with neither stays) and the words typed shall narrow the offers kept without downloading anything again, so typing over a list only looks the words up. The counts left out by each stage, these three included, are part of the state.
_Acceptance:_ Tests: a region and a posting window narrow a loaded list; typing a word over a list of 20,000 offers makes no request.

### Part E — The state a screen reads

**FR-16 — The search's state.**
The system shall give a screen, through a React hook, the search's state: "nothing asked", "no pile published yet", "unreadable plate", "error", searching (with files done of total, and the offers of the first look), or done; the offers kept (in order, the intermediaries' apart), how many were judged, which files failed, the count left out at each stage, and, when `dbg` is set, each offer left out with its stage and reason; and whether the search downloaded only the newest offers. It never renders anything itself.
_Acceptance:_ Hook tests (Testing Library) over `msw` for each state; the state's types come from the API's generated types (`pnpm api:types`), never hand-written.

## 5. Non-functional requirements

- **Privacy:** the profile, the words typed and the places read stay in the browser. The only requests are `GET`s of the pile's files and catalogues by version; no query string carries anything of the visitor. (Which files a browser asks for tells a family and a country; indudex-api logs only route patterns for that reason.)
- **The legacy's matching:** for the same pile and plate, the offers shown and their order are the legacy's (FR-7, FR-9, FR-11, checked against the legacy's code over real files).
- **Speed:** judging the offers of a large search (20,000) takes under 200 ms on a mid-range phone's CPU (measured on the desktop with a 4× CPU slowdown); re-filtering typed words over them under 50 ms per key; measured before the feature closes and recorded in `tasks.md`.
- **Size:** the Aho–Corasick matcher and the gazetteer load only when words are typed, never with the page.
- **Same in every locale:** the same address gives the same offers under `/en`, `/es` and `/cat`; only the words a screen shows change.

## 6. Edge cases

- An offer whose country is empty (`cc: ""`, as the legacy writes an unknown country) is read as unknown, like `zz` (the rewrite's processor writes `zz`).
- The current version moves while a page is open: the page keeps its version until a file of it is gone (FR-6), then reads `/pile` again.
- A file of the pile fails while others arrive: the offers of the others are shown and the failure is in the state.
- A plate of an older catalogue (positions the current catalogues do not have yet): ignored as `003-plate` says.
- Two searches in quick succession: only the last one's result is ever shown.
- No `places.json` in a version (or it fails): words are matched as words, no place is read.

## 7. Out of scope

- Every screen: the filter panel and the controls that write `p`, `q`, `r`, `a` (`005`); the result list, the cards, the words that explain a stage, source attribution, more on scroll (`006`); the first page's latest offers (`008`).
- Reading a CV (`007`).
- The company directory's search box (`010`; the legacy's `index-search.ts`).
- Anything the backend does: building, deduplicating or translating the pile.

## 8. Completion criteria

- FR-1 to FR-16 pass their acceptance tests, and `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` is green (no screen, so no new e2e).
- The comparison with the legacy's code over real files (FR-7, FR-9) and the measurements of section 5 are recorded in `tasks.md`.
- `src/lib/api/schema.d.ts` regenerated from indudex-api with `pnpm api:types`.

## 9. Open questions

- None. (2026-12-02: the whole engine here; no screen; Argus copied into TypeScript; `q`, `r`, `a`, `all`, `co`, `dbg` read here with the legacy's names.)
