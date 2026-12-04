# Plan: Offer page

Implements `spec.md`. Status: done (2026-12-04).

```
src/features/offer-page/
  read-offer.ts       # server-only: readPile over serverApi, then lookup/<bucketOf(id, 4096)>.json; offer | gone | unknown | failed; React cache
  similar-search.ts   # the search's #p= for occupations in a country
  offer-metadata.ts   # title, description, Open Graph (SITE_URL, default https://indudex.com), noindex without an offer
  offer-page.tsx      # server component: PageHead, 006's OfferCard, the similar search, back to search
  test-pile.ts, test-render.tsx
src/app/[locale]/offer/[id]/page.tsx   # revalidate 600
```

- `004`'s `pile-files.ts` becomes `pileFilesOf(client)` (the browser's `api`, or `serverApi`) and gains `lookup`; its index exports `pileFilesOf`, `PileRequestError`, `catalogueIdsOf` and the lookup types.
- `006`'s `OfferCard` takes only the sources and the degrees; `ShareButton` builds the page's address with next-intl's `getPathname`; `titleOf` exported.
- `e2e/mock-api.mts` serves the catalogues, regions and lookup files built from 004's fixtures (one offer gone).

## Decisions

- Plan: the page reads the whole `readPile` (catalogues for the plate's ids) rather than three files. Why: one path, cached by ISR for ten minutes per id.
- Plan: gone/unknown answer 200 with `noindex`, not 404. Why: Next 16.4.5's 404 is an empty shell the browser fills (002); the page must be in the server's HTML.
