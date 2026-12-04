# Spec: Offer page

Status: done (2026-12-04). From the owner's answers of 2026-12-04: a page per offer at `/<locale>/offer/<id>`, rendered on the server with the offer's title in `<title>` and an Open Graph preview; Share copies this address; an offer that has gone says so and links to a similar search. The data: indudex-scrapper `022-offer-lookup` files every offer by its id's FNV-1a modulo 4,096, with the offers gone in the last 60 days; indudex-api `006-offer-detail` serves those files.

## 1. Context and goal

Share (`006-results` FR-7) gave the advert's address at its source: a shared link left the site, and broke when the source took the advert down. **Goal:** every offer has its own page on the site, readable without loading the pile. **Why:** a link sent to a friend opens at once, previews well in a chat, and still leads somewhere when the job has gone.

## 2. Users

Anyone opening a shared offer, in any of the site's three languages; chat apps and search engines reading its preview.

## 3. User stories

- As a visitor sharing an offer, I want to send a link to it on Indudex.
- As someone opening that link, I want to see the offer at once, and offers like it.
- As someone opening it after the job closed, I want to be told, and sent to similar offers.

## 4. Functional requirements

**FR-1 — The page.** _Acceptance:_ WHEN `/<locale>/offer/<id>` is opened for an offer in the current pile, THE SYSTEM SHALL render its card (as the results draw it) in the server's HTML, reading the current pile and the one lookup file its id hashes to.

**FR-2 — Title and preview.** _Acceptance:_ THE SYSTEM SHALL title the page "<title in the page's language> · <employer> · Indudex" and give Open Graph's title, description (employer, town) and the page's own address on the site (`SITE_URL`).

**FR-3 — Share.** _Acceptance:_ WHEN Share is pressed on any card, THE SYSTEM SHALL share or copy the offer's page in the page's language, not the source's address.

**FR-4 — Similar offers.** _Acceptance:_ THE SYSTEM SHALL link the page to the search page with a profile code of the offer's occupations in its country (only those the catalogues hold); none when neither is known.

**FR-5 — Gone, unknown, failed.** _Acceptance:_ WHEN the id is under `gone`, THE SYSTEM SHALL say the offer is no longer listed, name its title, and link to similar offers; WHEN no file holds the id (or it is not an id), say it was not found; WHEN the pile does not answer, say the offer could not be read. Each leads back to the search and is kept out of search engines (`noindex`).

## 5. Non-functional requirements

- Only the offer's own source and the degrees' names go to the browser with the card.
- Each page kept ten minutes (ISR), as the sources page.
- Responsive and WCAG 2.2 AA in light and dark.

## 6. Out of scope

- The advert's own text (never shown, as the cards).
- A gone offer's whole record: the processor keeps only what a similar search needs.

## 7. Completion criteria

FR-1 to FR-5 tested (Vitest, Playwright on three sizes with axe); every check green.
