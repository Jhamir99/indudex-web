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
