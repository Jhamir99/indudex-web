# Test fixtures: a real pile

Taken on 2026-12-02 from indudex.com's own published files (the legacy site's build of 2026-12-02 21:09 UTC, 464,837 offers), fetched half a second apart for indudex-api's measures, so the search is tested on real offers. The legacy's published shape is the rewrite's (`indudex-scrapper`'s published schemas), except where noted.

| File | From | Changed |
| --- | --- | --- |
| `index.json` | `https://indudex.com/data/index.json` | `words.dir` is `words` (the legacy names a timestamped folder; the rewrite's processor writes `words`) |
| `places.json`, `regions.json` | `data/places.json`, `data/regions.json` | no |
| `catalogues/<name>.json` | `https://indudex.com/catalogues/<name>.json` | the legacy's `_about` text becomes an `about` header (the rewrite's), naming where it came from; entries and their order untouched (the same as indudex-scrapper's `catalogues/`) |
| `offers/latest.json` | `data/offers/latest.json` | no: 500 offers, 38 families, 23 countries |
| `offers/7233-be-1.json` | `data/offers/7233-be-1.json` | its first 500 offers only (the file holds 4.2 MB) |
| `words/t-0.json`, `b-0.json`, `c-es.json`, `o-0.json` | `data/words/20261202210919/…` | no |

Two offers of `latest.json` (and two of `o-0.json`) have `cc: ""`, as the legacy writes an unknown country; kept as they are (spec §6).

Checked before saving: no field but the address `u` holds an e-mail address or a phone number. The titles, employers and places are those of public job adverts.

## `legacy-word-index.json`

Not from indudex.com: the word index the legacy's own builder (`builder/word-index.ts`, JustJans/indudex at `26dba50`) writes for the made-up records of its `test/word-index.test.mjs` (400 offers, and its company and Catalan cases), built on 2026-12-02 in the scratchpad, so the web's search of the index is held to the legacy's index and its plain search. Files with nothing in them are left out; the test answers them empty.

## `legacy-golden.json`

The legacy's own answers over this folder's offers, index and places: its `makeJudge` and `sortOffers` (with Argus v1.11.0's `filters.mjs`, as the legacy runs them), `shardFiles`, `readQuery` and `scopeCountries`, at JustJans/indudex `26dba50`, run on 2026-12-02 by a scratchpad script for offer pile T013 (its `engine.js` and `app/vendor/` generated as its own tests do). 18 profiles that reach every stage, 1,357 offers each (24,426 verdicts), the kept offers' order, the files each search chooses, and 30 queries read. `legacy-golden.test.ts` holds the web to it.
