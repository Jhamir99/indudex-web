# Spec: Company directory

Status: approved (2026-12-04). Written from the outline, the legacy's Index (`web/app/features/directory/{DirectoryPage,CompanyPanel,useCompanyPanel,useDirectoryData,companies,list}.ts(x)`, `app/lib/{company-card,index-search,company-key}.ts`, `web/app/features/search/results/OfferMeta.tsx`'s employer link, `web/app/components/SiteNav.tsx`, `docs/research/{directory,index-search}.md`, at `847ee526`), indudex-scrapper's `008-companies` (the directory, the registers' companies and the cards it publishes), the lines `009-about` left for this feature, and the owner's answers of 2026-12-04: all of the legacy's Index (the countries, the companies with their panel, the places filter, the open registers' companies); an offer card's employer links to its row in the Index, its panel open; the panel a popover beside its row on a tablet or a computer and a sheet from the foot of the screen on a phone; indudex-api serves the directory in a feature of its own, numbered 005, before this one is planned; the sector's names published by indudex-scrapper as a catalogue.

## 1. Context and goal

Each version indudex-scrapper publishes holds the employers' directory (every employer the site has listed, with today's offers, the occupation group it hires most for and its place), the companies of the open registers country by country (Norway's Brønnøysund, France's Sirene, the province of Barcelona's census: about 155,000, with their sector, size and website), and a card for each employer and register company, filed in 512 files by key: what it hires for, where, pay, work mode, its registers. indudex-api does not serve any of them yet.

The legacy's Index page listed every country with today's offers and every company, searched, ordered and narrowed to places, each company opening a panel beside its row; an offer's card linked its employer to that row. `006-results` left the employer as text until this feature; `009-about` left the Index's lines on the privacy and contact pages for it.

**Goal:** the Index page in every locale (the countries, the companies and their panels, search, order and places), the employer's link from every offer card, and the Index's lines on the privacy and contact pages.

**Why:** a visitor looking for work often thinks in employers before titles ("who hires naval engineers in Galicia?"); the directory answers that, and leads each company back to its offers and its own careers page.

## 2. Users

- **Visitor** on a phone, a tablet or a desktop, browsing employers by country and place, or arriving from an offer's employer.
- **Employers and people named as employers**, who need to know how to be removed.
- **indudex-scrapper and indudex-api** (indirectly): publish and serve what the page reads.

## 3. User stories

- As a visitor, I want every country with offers today and its count, and to open its offers in one tap.
- As a visitor, I want every company that hires for these jobs, the fullest first or A to Z, narrowed to the countries, regions and provinces I tick.
- As a visitor, I want to find a company by typing part of its name, or a country.
- As a visitor, I want a company's panel: what it hires for, where, its pay and work mode, its sector and size, its offers and its careers page.
- As a visitor reading an offer, I want its employer's panel in one click.
- As a person named as an employer, I want to know how to have my name removed.

## 4. Functional requirements

### Part A — The Index

**FR-1 — The page.**
The Index shall be at `/<locale>/directory` ("Index", "Índice", "Índex"), titled "Index · Indudex", with the lead "Every country with offers, and every company that hires for these jobs.", a search box, a choice of view (Countries, Companies), a choice of order (Most offers, A to Z), the places filter, a status line, and the list. The header's menu links it first, as the legacy's did ("Index" at every width).
_Acceptance:_ WHEN `/es/directory` is opened, THE SYSTEM SHALL show the Index in Spanish with its title, its controls and a list. WHEN any page is opened, THE SYSTEM SHALL show "Index" first in the header's menu.

**FR-2 — Countries.**
The Countries view shall list every country with offers today (the pile's index), with its count, in the order chosen; a country opens its offers on the search page (that country's search). The search box narrows it by any of a country's names (English, Spanish, Catalan, its own).
_Acceptance:_ WHEN the Countries view is shown, THE SYSTEM SHALL list each country of the pile with its count, the fullest first. WHEN a country's row is chosen, THE SYSTEM SHALL open the search page searching that country. WHEN "Alemania" is typed, THE SYSTEM SHALL show Germany.

**FR-3 — Companies.**
The Companies view shall list every employer with its offers today in the places chosen (none chosen: all), the occupation group it hires most for and its place as people say it ("Santpedor, Cataluña, España"), and the open registers' companies with 0 offers; an employer with none there today but some before shows 0. 200 rows at a time, then "Show more (N left)", pressing itself near the view (as `006`'s list). The status line says what is listed ("1,234 employers in Spain · 210 with offers today").
_Acceptance:_ WHEN the Companies view is shown with nothing chosen, THE SYSTEM SHALL list the employers, the fullest first, 200 at first. WHEN the visitor scrolls to the end, THE SYSTEM SHALL show 200 more. WHEN Spain is ticked, THE SYSTEM SHALL count each employer's offers in Spain and say how many employers have offers there today.

**FR-4 — Searching.**
The search box shall narrow both lists 150 ms after the last key, as the legacy's did: each word anywhere in a name, accents and capitals ignored, the name run together counting too ("thyssenkrupp", "eon" for E.ON); a country named among the words lists that country's employers ("Siemens España": the Siemens of Spain); a company named after a country found by its whole name; the closest first (the name as typed, then names whose words start with those typed, then the rest; within each, the order chosen). The status line says the count found, read out without moving the focus; Enter does not leave the page.
_Acceptance:_ WHEN "thyssen" is typed, THE SYSTEM SHALL list the companies whose names hold it, the exact and word-start matches first. WHEN "Siemens España" is typed, THE SYSTEM SHALL list the Siemens companies with offers or registered in Spain. WHEN nothing matches, THE SYSTEM SHALL say "No employer matches “…”".

**FR-5 — Places.**
The places filter shall offer the countries with offers, and in each its regions and provinces (`005`'s place lists and rules), to tick; the companies are those of the places ticked (with their offers there, and the register companies placed there), and the view, the order and the places live in the address (`#companies/es,fr/ES51`), so Back and a shared link restore them.
_Acceptance:_ WHEN Spain and then Cataluña are ticked, THE SYSTEM SHALL list the companies with offers or registered in Cataluña and write `#companies/es/ES51`. WHEN that address is opened, THE SYSTEM SHALL show the same list.

**FR-6 — Loading.**
The page shall show the countries first, then the employers (the largest file, downloaded at once but waited for only after the countries are drawn), then the register companies country by country in the background; while they arrive, the list keeps its place on the screen, its rows drawn and an open panel by its row. A file that fails says so ("Something went wrong: …") with Try again.
_Acceptance:_ WHEN the page opens, THE SYSTEM SHALL draw the countries before the employers arrive. WHEN the register companies of a country arrive while a panel is open, THE SYSTEM SHALL keep the panel open by its row. WHEN the employers' file fails, THE SYSTEM SHALL say so and offer Try again.

### Part B — A company's panel

**FR-7 — Opening.**
A company's row shall open its panel: anchored beside its row (under or over it, wherever it fits) from tablet width, rising from the foot of the screen on a phone; the focus moves to the company's name in it; the row again, a press outside, Escape or its close button shut it, the focus back on the row. Its card is asked for ahead, as a pointer nears the row, a finger touches it or the keyboard reaches it, so the panel opens whole; until then the row shows it is pressed. A card that cannot be read says "This card could not be loaded."
_Acceptance:_ WHEN a row is pressed on a desktop, THE SYSTEM SHALL open its panel beside it with the focus on its name. WHEN Escape is pressed, THE SYSTEM SHALL close it and put the focus back on the row. WHEN the visitor is on a phone, THE SYSTEM SHALL open it from the foot of the screen.

**FR-8 — What it says.**
The panel shall say, from the company's card, as the legacy's did: its name and its row's note; how many offers it has today and how many in the places chosen ("No offers today" when none); what it hires for (each occupation group with its count, a bar of its share, its occupations); where (its towns with most offers, and in how many towns); the pay its adverts state; their work modes; its sector (the register's activity, named in the page's language, FR-13), size and register; for a register company, the employer its offers belong to; a link to all its offers on the search page; its careers page or website (new tab, no referrer); the registers its figures come from, credited; and "Your company? Send us your logo" (a mail to the contact address; no logo is shown).
_Acceptance:_ WHEN an employer's panel opens, THE SYSTEM SHALL show its offers today, its groups with their counts, its towns, pay and modes as its card gives them, and "See its offers" opening the search for it. WHEN a register company's panel opens, THE SYSTEM SHALL show its sector, size and register, and its website.

### Part C — Around the Index

**FR-9 — The employer's link on every offer card.**
An offer card's employer (`006`) shall link to `/<locale>/directory#employer/<name>`, which opens the Companies view with nothing chosen, in its order, drawn from a few rows above that employer (under "Show earlier"), its panel open; an employer not found in the directory opens the list with its name in the search box.
_Acceptance:_ WHEN an offer's employer is followed, THE SYSTEM SHALL show the Index with that employer's panel open by its row. WHEN the address names an employer the directory does not hold, THE SYSTEM SHALL search for its name.

**FR-10 — The Index's lines on the about pages.**
The privacy page shall add, as the legacy's did: "The Index shows employers' names as public adverts give them. Anyone can ask for theirs to be removed on the contact page, and complain to their data protection authority (in Spain, the AEPD)."; the contact page: "To take your name off the Index, write with the name as it appears there."
_Acceptance:_ WHEN the privacy and contact pages are opened, THE SYSTEM SHALL show those lines in the page's language.

**FR-11 — Words in three languages.**
Every word shall come from `messages/{en,es,ca}.json`, from the legacy's own translations where they exist; numbers, places and lists formatted by the page's language.
_Acceptance:_ The messages' test passes; e2e in `/es` and `/cat` shows the Index and a panel in Spanish and Catalan.

### Part D — The other repositories

**FR-12 — The directory served.**
indudex-api shall serve, for any kept version, the directory (`companies.json`), each country's register companies (`companies/<cc>.json`) and the cards (`cards/<n>.json`), as it serves the pile's files (by version, cached for good, compressed), described in OpenAPI.
_Acceptance:_ indudex-api's `005-company-directory` (specified and built before this feature is planned).

**FR-13 — The sectors' names published.**
indudex-scrapper shall publish its `activities` catalogue (the registers' activities named in each table: NACE Rev. 2 and 2.1, CNAE-2009) with the others, credited, and indudex-api serve it as it serves the catalogues.
_Acceptance:_ the feature in each repository (the scrapper's published set grows, its catalogue version goes up; the API's catalogue names grow), before this feature is planned.

## 5. Non-functional requirements

- **Speed:** the countries drawn before the employers arrive; a list of 155,000 rows never drawn whole (200 at a time); a key typed in the search box answered within a frame on a mid-range phone once the 150 ms pause ends (the legacy's measure: working rows out as they are read, not when they arrive).
- **Privacy:** what the visitor searches, ticks and opens stays in the browser; the cards are asked for by file, never by the visitor's search.
- **Responsive:** two columns of rows from tablet width, one on a phone; the panel never off screen; 44 px targets on a phone; no horizontal scroll at 360 px.
- **Accessible:** WCAG 2.2 AA (axe in e2e, light and dark, with a panel open); the status line a live region; the panel a dialog with its name, its focus managed; the share bars not the only way the counts are said.

## 6. Edge cases

- A company with offers today in no place chosen but some elsewhere: listed with 0 in the places chosen, its panel saying its total.
- Two register companies with the same name in two countries: distinct rows and panels (keyed by country and name).
- An employer's name that is a country's name ("Portugal Telecom"): found by its whole name.
- The registers of a country not arrived yet when it is ticked: its employers listed, its register companies added as they arrive.
- A version moved while the page is open: the files of the version the page began with stay, until it is opened again.
- An `#employer/` address on the search page's language prefix the visitor did not choose: the Index in that language.

## 7. Out of scope

- Logos (none shown; the request link only).
- An employer's own page with its own address for search engines.
- Editing or claiming a company.
- Serving the files (indudex-api's feature) and publishing the activities (indudex-scrapper's).

## 8. Completion criteria

- FR-1 to FR-11 pass their acceptance tests; FR-12 and FR-13 are built in their repositories; `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` and `pnpm test:e2e` (mobile, tablet, desktop, axe light and dark) are green.

## 9. Open questions

- None. (2026-12-04: all of the legacy's Index; the employer's link from every card; a popover and a bottom sheet; indudex-api's directory as its 005, offer detail moved to 006; the activities published by the scrapper.)
