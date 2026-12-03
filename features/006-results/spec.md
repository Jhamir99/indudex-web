# Spec: Results

Status: approved (2026-12-03). Written from the outline, the legacy's results (`web/app/features/search/results/{OfferList,OfferCard,OfferMeta,OfferDetails,ShareButton,Empty}.tsx`, `useDetails.ts`, `web/app/hooks/useAutoMore.ts`, `web/app/lib/memory.ts`, the result lines of `SearchPage.tsx` and `view.ts`, `app/lib/contract.ts` at `26dba50`), the search engine of `004-offer-pile` and the page of `005-filters`, and the owner's answers of 2026-12-03: a card's town opens Google Maps and its employer stays text until the company directory (`010`) links it; a translated title keeps "Show original", and an untranslated one says why; the results always end with when the offers were updated, warning when the sources were read more than two days ago.

## 1. Context and goal

`004-offer-pile` gives the search's state: the offers kept in order, the intermediaries' apart, how many each stage left out, why each was left out (with `dbg`), and for a words-only search the next page to fetch. `005-filters` puts the bar, the Filters panel and a status line on `/[locale]`. Nothing yet shows the offers themselves.

The legacy showed them as cards under the bar: the title (translated, linking to the offer at its source), Share at its right, then the employer, the town and how long ago it was posted, then tags (the source, the pay, the work mode, the contract, the working time, the years asked), and a Details button for the rest (tools, languages, degree, a campaign's towns, the closing day). The advert's own text was never shown. Forty at a time, "Show more" pressing itself as the visitor neared it; the intermediaries' offers after a line of their own; zero results said how many each stage left out and how to loosen the filters. Offers whose page the visitor opened were drawn darker, remembered on that device only.

**Goal:** the list of offers under the search page's bar, each offer's card and details, the source credited as its licence asks, Share, the marks of what was opened, more as the visitor scrolls, the empty state, and when the offers were updated.

**Why:** this is what the product is for: finding an offer and going to it at its source.

## 2. Users

- **Visitor** on a phone, a tablet or a desktop: reads the list, opens an offer at its source, shares one, scrolls for more.
- **Sources** (indirectly): credited as their licences ask (Adzuna: "Jobs by Adzuna").
- **The other features**: `008` shows the newest offers on the first page with the same card; `010` links the employer.

## 3. User stories

- As a visitor, I want each offer's title in my language, its employer, town, age and facts at a glance, and one click to the offer at its source.
- As a visitor, I want to see the title as the employer wrote it when it was translated.
- As a visitor, I want more offers as I scroll, without a button hunt.
- As a visitor, I want to see which offers I already opened, on this device, and nobody else to know.
- As a visitor, I want to share one offer with a friend.
- As a visitor with no results, I want to know which filter left them out.
- As a visitor, I want to know how fresh the offers are.

## 4. Functional requirements

### Part A — The list

**FR-1 — Where and what.**
Under the search page's bar and status line, the system shall list the offers of `004`'s view (the employers' own, then, after a line "Via intermediaries (N)", the intermediaries'), in that order, as cards; the list is a list (`ul`) a screen reader announces with its length. While a search is still downloading, its first look is listed, and the list keeps what "Show more" opened when it is drawn again for the same search.
_Acceptance:_ Tests: a result's offers in order, the intermediaries' after their line; e2e: a search lists its cards on each size.

**FR-2 — Forty at a time, more as the visitor scrolls.**
The list shall show 40 offers, then "Show more (N left)", which shows 40 more and presses itself when it comes within a screen of the view (an `IntersectionObserver`); for a words-only search, it fetches the next page (`004`'s `more()`) and waits while a page downloads, so two pages never draw over each other. A new search starts again at 40.
_Acceptance:_ Tests: 100 offers show 40, then 80, then 100 with no button; the button presses itself when observed; a words-only result asks `more()` once per press and not while loading; e2e: scrolling to the end of a long list shows more.

### Part B — The card

**FR-3 — The title.**
A card's title shall be the offer's title in the page's language (`te`, `ts`, `tc` for `en`, `es`, `ca`), the original (`t`) when it has none, linking to the offer at its source in a new tab with no referrer (`rel="noopener noreferrer"`). When the shown title is a translation that differs from the original, "Show original" (and "Show translation") switches between them; when the offer's source asks for its offers not to be translated (`nt` other than the page's language), "Untranslated" opens the reason.
_Acceptance:_ Tests on real offers: the Spanish page shows `ts`; an offer without `ts` shows `t`; the toggle; an untranslated offer's reason; the link's target and rel.

**FR-4 — Under the title.**
A card shall say the employer (text), the town and its country ("Brussels, Belgium"; the town alone when it is the country's name or already names it; the country alone when there is no town; for a campaign, the town nearest the town typed and "and N more towns"), and how long ago the offer was posted (by its day, else the day it was first seen; "today", "yesterday", "3 days ago", in the page's language). The town, when the offer has a position, opens Google Maps at it in a new tab; only on the visitor's click, and nothing about the search goes with it.
_Acceptance:_ Tests on the legacy's cases of the town line; the age at fixed days; the Maps link's address and rel.

**FR-5 — The tags.**
A card shall show, when the offer states them: the source, credited as its licence asks ("via <source's short name>"; "via agency site" for an agency's offer read on its own site; Adzuna's "Jobs by Adzuna", both words linking to Adzuna's site in the offer's country, the spaces unbreakable); the pay ("€30,000–34,000 a year", in the offer's currency and period, as the page's language writes numbers); the work mode; the contract ("Temporary · 6 months", "Permanent", "Agency work", …); the working time ("Full-time", "Part-time · 20 h"); and the years asked ("asks 3+ years").
_Acceptance:_ Tests for each tag on the legacy's cases and real offers; the Adzuna tag's links per country.

**FR-6 — Details.**
An offer with more to say shall have Details (a disclosure: `aria-expanded`, `aria-controls`), opening under the card one row per fact with its icon: the tools it names, the languages and degree it asks, every town of a campaign, the closing day. The card opens and shuts its details also on a click anywhere on it that is not a link or a control and does not end a text selection.
_Acceptance:_ Tests: an offer with languages and a closing day has Details with those rows; one with none has no button; a click on the card opens it, on its title link does not, a selection does not.

**FR-7 — Share.**
An icon at the top right of each card shall share the offer's own link (its address at the source) with its title, employer and town through the device's share menu (`navigator.share`); where there is none, the link is copied and the icon turns into a tick for two seconds, said to screen readers ("Link copied", or "Could not copy the link").
_Acceptance:_ Tests with `navigator.share` mocked and absent (clipboard mocked, and refused).

**FR-8 — What the visitor opened, on this device only.**
An offer whose page at its source the visitor opened (its title link followed, by click or middle button) shall be drawn as seen, as Indeed's "Viewed" marks them, on every later search; kept in this browser only (`localStorage`, key `indudex:seen`, the last 3,000, each for 90 days, the legacy's key, so marks made on indudex.com stay). Cards whose details are open stay open when the list is drawn again (the tab's `sessionStorage`, key `indudex:opened`, the last 50). In a private window either is kept for the page only. Nothing of it leaves the browser; the marks are read only after the page has hydrated (`CLAUDE.md`).
_Acceptance:_ Tests: following a title marks it seen, kept after a new render and a reload (storage), forgotten after 90 days; a storage that throws (private window) keeps marks for the page; no request carries them.

### Part C — Around the list

**FR-9 — No results.**
When a search matches nothing, the list's place shall say "0 of N offers match", how many each stage left out (by occupation, title, country, distance, work mode, salary, years, contract, degree, language, region, date posted, search words; only the stages that left some out), and how to loosen the filters. With `dbg` in the address, a box under the list shall say why each offer was left out (the first 300): its stage and its reason in words (`004`'s reason codes, worded here: "requires German", "more than 25 km from Vigo", "the title has the blocked word «senior»", …).
_Acceptance:_ Tests: an empty result lists its stages with their counts; every reason code of `004` has words in the three languages (a test over the codes); e2e: `dbg` shows the box.

**FR-10 — When the offers were updated.**
At the foot of the results there shall always be a line "Offers updated 3 hours ago · Every offer links to its source." (the pile's `generated_at`), and, when the sources were read more than two days before (the index's `crawled_at`), "The sources were last read N days ago; some offers may have closed since."
_Acceptance:_ Tests with a fixed clock: hours, days; the warning past two days and not before.

**FR-11 — The page's status line.**
`005`'s status line shall keep saying what the search is doing (loading, the count, a failure); the list replaces nothing of it.
_Acceptance:_ e2e: the count line and the list together.

**FR-12 — Words in three languages.**
Every word shall come from `messages/{en,es,ca}.json`, from the legacy's own translations where they exist; dates and numbers formatted by the page's language.
_Acceptance:_ The messages' test passes; e2e in `/es` and `/cat` shows a card's tags in Spanish and Catalan.

## 5. Non-functional requirements

- **The advert's own text is never shown** (`AGENTS.md`): only what the pile publishes.
- **Responsive:** cards full width on a phone; the title wraps, never truncated; tags wrap; 44 px targets on a phone (Share, Details, Show more); no horizontal scroll at 360 px.
- **Accessible:** WCAG 2.2 AA (axe in e2e, light and dark, a card's details open); the list and its length announced; Share and Details named by their offer ("Share this offer: <title>"); seen cards distinguished by more than colour (a "Viewed" word, visually hidden or shown).
- **Privacy:** no request about what the visitor opened or shared; the marks only in this browser; the Maps link only followed on a click.
- **Speed:** drawing 40 cards and pressing "Show more" stay within a frame on a mid-range phone; a long result is never drawn whole.

## 6. Edge cases

- An offer with no address (`u` empty or not `http(s)`): the title is text, Share is not offered.
- A title in a script the page's font lacks: shown as it is.
- An offer seen on one search and missing from the next: its mark stays until it expires.
- The pile's version moves while the list is shown: the list stays until the next search (`004`).
- Pay with no figures, or only a top: written as the source gives it ("up to €40,000 a year").

## 7. Out of scope

- The employer's link to its panel, and the directory: `010`.
- The first page's newest offers (`008`), which reuse the card.
- The privacy page that says what is kept and forgets it on request: `009`.
- Reading a CV: `007`.

## 8. Completion criteria

- FR-1 to FR-12 pass their acceptance tests; `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` and `pnpm test:e2e` (mobile, tablet, desktop, axe light and dark) are green.

## 9. Open questions

- None. (2026-12-03: the town opens Maps, the employer waits for 010; "Show original" and "Untranslated" kept; the update line always, with the legacy's warning past two days.)
