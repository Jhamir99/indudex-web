# Spec: About pages

Status: approved (2026-12-04). Written from the outline, the legacy's about pages (`web/app/features/about/{privacy,sources,contact,our-bot,texts}.ts(x)`, `web/app/components/SiteNav.tsx`, `app/lib/site.ts`, at `847ee526`), indudex-scrapper's crawler (`USER_AGENT` naming `https://indudex.com/about/our-bot`, `shared/http/bot-signature.ts`: the key directory the website must publish), the notes `006` and `007` left for this page in `MEMORY.md`, and the owner's answers of 2026-12-04: the site runs on its own server behind Cloudflare's proxy, with Cloudflare's security cookie and Cloudflare Web Analytics, as the legacy said; the web serves IndudexBot's key directory; the lines about the company Index wait for `010`; the header links as the legacy's, and a footer on every page with all four.

## 1. Context and goal

The site promises things a visitor cannot see: their CV and filters never leave the browser, nothing about them is kept on a server, every source is credited as its licence asks, and the crawler behind the offers behaves. The legacy said so on four pages (privacy, sources, contact, our bot); the new site has none yet. The search keeps two marks in the browser (`006`: the offers opened, the cards with details open) and reads CVs on the device (`007`); both features left a note that this page must say so, and offer to forget the marks.

IndudexBot introduces itself with a User-Agent that names `https://indudex.com/about/our-bot`, and signs every request with a key whose public half the website must publish at `/.well-known/http-message-signatures-directory` (Web Bot Auth): Cloudflare, in front of sites the crawler reads, checks it there. The legacy served that directory from a Cloudflare Pages Function.

**Goal:** the privacy, sources, contact and our-bot pages in every locale, the bot's key directory, and links to them from every page.

**Why:** the product's privacy rules are its promise and must be written down; the sources' licences ask for their credit; site owners need to know what the crawler is and how to keep it out; and a crawler whose key directory is missing is refused by the CDNs that check it.

## 2. Users

- **Visitor**, wanting to know what the site does with their data, where the offers come from, and how to write.
- **Site owners and CDNs**, reading what IndudexBot is, how to block it, and checking its signatures.
- **Sources**, credited as their licences ask.

## 3. User stories

- As a visitor, I want to read in plain words that my CV and filters stay on my device, and what my browser keeps.
- As a visitor, I want to forget the offers I opened, in one click.
- As a visitor, I want to see every source of the offers, its licence, and when the offers were rebuilt.
- As a visitor or a site owner, I want an address to write to, for questions and removals.
- As a site owner, I want to know what IndudexBot reads, how it identifies itself and how to keep it out.
- As a CDN, I want IndudexBot's public keys at the address its signatures name.

## 4. Functional requirements

### Part A — The pages

**FR-1 — Where they are.**
The four pages shall be at `/<locale>/about/privacy`, `/about/sources`, `/about/contact` and `/about/our-bot` under each locale's prefix (`/en`, `/es`, `/cat`), each with its own title ("Privacy · Indudex", …) and its words in the page's language. The address the crawler's User-Agent names, `/about/our-bot` with no prefix, leads to the bot page (in the reader's language, or English for a reader that says none).
_Acceptance:_ WHEN `/es/about/privacy` is opened, THE SYSTEM SHALL show the privacy page in Spanish with its title. WHEN `/about/our-bot` is asked for without an `Accept-Language`, THE SYSTEM SHALL lead to `/en/about/our-bot`.

**FR-2 — Privacy.**
The privacy page shall say, as the legacy did: the CV is read in the browser, never uploaded or stored; the code holds the filters and nothing else, in the address bar, which browsers never send to servers; no ads, the only cookie Cloudflare's security one (`cf_clearance`), and Cloudflare Web Analytics counting visits without cookies; the offers opened are marked as seen on this device only for 90 days, and the cards left open for the tab, and nothing of it leaves the browser. A button "Forget what I have seen" forgets both marks at once and says so. The small print: the pages come from the site's own server through Cloudflare, which keeps its own access logs (linked to Cloudflare's privacy policy); every offer links to its source without a referrer, and what that site does is its own; a personal, non-commercial project; the contact address.
_Acceptance:_ WHEN the privacy page is opened, THE SYSTEM SHALL say the lines above in the page's language. WHEN "Forget what I have seen" is pressed, THE SYSTEM SHALL remove every seen and opened mark from this browser and say "Forgotten.", and a search afterwards SHALL draw no card as viewed.

**FR-3 — Sources.**
The sources page shall list the sources of the current pile, each with its name (linking to its address when it is a web address), its licence and its credit, as `/pile`'s index gives them, and over the table "N offers, rebuilt <day and time>" in the reader's time zone; with no pile published, "The pile is not published yet." Under the table, the legacy's credits for the data and rules the site borrows (GeoNames, ESCO and the statistics offices' coding indexes, the Bundesagentur's search words, NUTS and the open company registers, the translation models with Mozilla's trademark note), how sources are read and how to have one removed, and a link to the bot page.
_Acceptance:_ WHEN the sources page is opened, THE SYSTEM SHALL list every source of the pile's index with its licence and credit, and the count and the time it was rebuilt. WHEN a source's address is not a web address, THE SYSTEM SHALL show its name without a link. WHEN no pile is published, THE SYSTEM SHALL say so and show the credits.

**FR-4 — Contact.**
The contact page shall show the project's address (`contact@indudex.com`) large, as a mail link that wraps rather than running off a phone, with a lead line ("Questions, mistakes, removals: anything about the site."), written in the page's HTML in a way address-collecting bots read less often (character references), as the legacy did.
_Acceptance:_ WHEN the contact page is opened, THE SYSTEM SHALL show the address as a `mailto:` link that does not overflow at 360 px. WHEN the page's HTML is read as text, THE SYSTEM SHALL not hold the address in plain letters.

**FR-5 — Our bot.**
The bot page shall say, as the legacy did: its User-Agent (the crawler's own string); how it reads (public pages only, no logins, forms or bot checks; robots.txt and Crawl-delay followed; requests spaced per server); the use of what it reads (search and indexing only; what a result shows; the advert's text never published; nothing used to train AI models or write AI answers; nothing sold or passed on); how to keep it out (the robots.txt lines); its signature (Web Bot Auth, RFC 9421, with a link to its key directory); and the contact address.
_Acceptance:_ WHEN the bot page is opened, THE SYSTEM SHALL show the User-Agent exactly as indudex-scrapper sends it, the robots.txt lines, and a link to `/.well-known/http-message-signatures-directory`.

### Part B — The key directory

**FR-6 — IndudexBot's public keys.**
`/.well-known/http-message-signatures-directory` shall answer IndudexBot's public key directory as the legacy's did (indudex-scrapper's `directoryWorker`): the public half of `BOT_SIGNING_KEY` as a JSON Web Key Set, typed `application/http-message-signatures-directory+json`, the answer itself signed with that key at the time it is sent (Cloudflare refuses a proof dated earlier), outside the locale prefixes. The private key reaches only the server's code, never a page or the browser's bundle. Where no key is configured, the address answers 404.
_Acceptance:_ WHEN the directory is asked for with a key configured, THE SYSTEM SHALL answer the key set with its type and a signature that verifies with that key, created at the request's time. WHEN no key is configured, THE SYSTEM SHALL answer 404. WHEN the site's browser bundle is searched, THE SYSTEM SHALL hold no part of the private key.

### Part C — Around every page

**FR-7 — Header and footer links.**
The header shall link Privacy and Sources from desktop width up, and Contact at every width, as the legacy's menu did; a footer on every page shall link all four pages (Privacy, Sources, Contact, Our bot), in the page's language, so each is reachable on a phone.
_Acceptance:_ WHEN any page is opened on a phone, THE SYSTEM SHALL show Contact in the header and the four links in the footer. WHEN it is opened from desktop width, THE SYSTEM SHALL show Privacy, Sources and Contact in the header. WHEN the current page is one of them, THE SYSTEM SHALL mark its link as the current page.

**FR-8 — Words in three languages.**
Every word shall come from `messages/{en,es,ca}.json`, from the legacy's own translations where they exist (every line of the four pages has one); dates and numbers formatted by the page's language.
_Acceptance:_ The messages' test passes; e2e in `/es` and `/cat` shows each page in its language.

## 5. Non-functional requirements

- **In the page's HTML:** each page's words, and the sources' table, are in the HTML the server sends (search engines, readers without scripts, the CDNs that read the bot page).
- **Privacy:** these pages make no request of their own beyond the site and the API; the key never leaves the server.
- **Responsive:** readable at 360 px; the sources' table scrolls inside its frame, never the page; the long contact address and the User-Agent wrap.
- **Accessible:** WCAG 2.2 AA (axe in e2e, light and dark); "Forgotten." announced in a live region; the current page marked in the menus.

## 6. Edge cases

- The pile not published, or the API not answering, when the sources page is built: "The pile is not published yet." and the credits; never an error page.
- A source with no credit: its licence alone.
- The forget button pressed in a private window, or with storage refused: the marks held for the page are forgotten all the same, and it says so.
- `BOT_SIGNING_KEY` set but unreadable: the directory answers 404, and the server says why in its log once.
- A reader in another time zone: the rebuild time in theirs, after the page has hydrated (the server's HTML says it in the publishing zone, Europe/Madrid).

## 7. Out of scope

- The company Index's lines (employers' names, removing one's name, the data protection authority) on the privacy and contact pages: `010`, when the Index exists.
- Adding Cloudflare Web Analytics' beacon: Cloudflare's proxy injects it; nothing in the site's code.
- Terms of use, a cookie banner (only a strictly necessary cookie and cookieless analytics), an imprint.
- Generating or rotating the bot's key: indudex-scrapper's tools (`newKey`); the web only reads it.

## 8. Completion criteria

- FR-1 to FR-8 pass their acceptance tests; `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` and `pnpm test:e2e` (mobile, tablet, desktop, axe light and dark) are green.

## 9. Open questions

- None. (2026-12-04: Cloudflare's proxy with its security cookie and Web Analytics; the key directory served by the web; the Index's lines with 010; the legacy's header links and a footer with all four.)
