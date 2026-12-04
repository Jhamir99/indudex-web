# Directory test fixtures

A slice of a real published version (indudex.com's `data/` of 2026-12-04, fetched for indudex-api's `005-company-directory` T003), written by `node scripts/directory-fixtures.mts <version folder> <indudex-scrapper checkout>`:

- `companies.json`: the 150 employers with most offers and every employer whose card is in `cards/0.json` (219 rows), with the groups' names and the registers' counts; indudex.com's legacy `more` count dropped (our processor writes none).
- `companies/no.json`: Norway's first 400 register companies and those whose card is in `cards/0.json` (423).
- `cards/0.json`: one card file (461 cards), a town without a country dropped from a card's towns (our processor writes none).
- `activities.json`: indudex-scrapper's `catalogues/activities.json` (published since its `020`).

The index, catalogues and regions of the same version are `004-offer-pile`'s fixtures. Rebuild when the shapes change.
