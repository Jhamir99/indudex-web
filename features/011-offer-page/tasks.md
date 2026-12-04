# Tasks: Offer page

**Depends:** `004`, `006` (done); indudex-scrapper `022-offer-lookup`; indudex-api `006-offer-detail`.

- [x] **T001 — The page, its metadata, Share** · FR: FR-1 to FR-5
      2026-12-04: done. `src/features/offer-page/`, the route, `pileFilesOf` and `lookup` in 004, the card's narrowed props and Share in 006, `OfferPage` messages in three languages, `api:types` regenerated against indudex-api `feat/006-offer-detail`. Unit: 773 (read-offer, similar search, page and metadata in Spanish). e2e: 256 passed, 2 skipped (offer in the server's HTML with og:url, title, similar search, 360 px; gone and unknown in /en and /cat; axe light and dark; Share copies the page and the page shows that offer).
- [x] **T002 — Close**
      2026-12-04: done. `CLAUDE.md`, `MEMORY.md`, `features/README.md`.
