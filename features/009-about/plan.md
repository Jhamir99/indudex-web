# Plan: About pages

Implements `spec.md` (FR-1 to FR-8). Status: approved (2026-12-04). A port of the legacy's about pages (`web/app/features/about/*`, `components/SiteNav.tsx`) and of indudex-scrapper's key directory (`shared/http/bot-signature.ts`: `signingKey`, `signed`, `directoryWorker`'s answer), as Next 16 pages and a route handler.

## 1. Constitution and spec check

- Only the spec's pages, the key directory and the links. No Index lines (010), no analytics code, no terms or banner.
- Logic (the forgetting, the signature, the rebuilt time) tested with Vitest; the pages with Playwright on three sizes, axe in light and dark.

## 2. Where it goes

```
src/features/about/
  index.ts                   # PrivacyPage, SourcesPage, ContactPage, OurBotPage
  privacy-page.tsx           # the lines, ForgetButton, the small print
  forget-button.tsx          # "Forget what I have seen" (client): 006's forgetMarks, "Forgotten." in a live region
  sources-page.tsx           # Server Component: the pile's sources from the API on the server; the credits
  rebuilt-at.tsx             # "N offers, rebuilt <when>" (client): Europe/Madrid in the server's HTML, the reader's zone after hydration
  contact-page.tsx           # the address as character references (dangerouslySetInnerHTML of a mailto link)
  our-bot-page.tsx           # the parts; BOT_USER_AGENT, the robots.txt lines
  site-facts.ts              # CONTACT, BOT_USER_AGENT, KEY_DIRECTORY_PATH: indudex-scrapper's values, a note to keep them in step
  key-directory/
    signing.ts               # server-only: the scrapper's signingKey, thumbprint and signed, copied
    directory.ts             # server-only: directoryAnswer(key, authority, now): body, type, Signature-Input, Signature
src/app/[locale]/about/{privacy,sources,contact,our-bot}/page.tsx   # routes: setRequestLocale, generateMetadata, the feature's page
src/app/.well-known/http-message-signatures-directory/route.ts      # GET: the directory, or 404 without a key
src/lib/api/server.ts        # server-only: the API client for Server Components (API_URL, else NEXT_PUBLIC_API_URL)
src/features/site-shell/
  header/nav-items.ts        # + Privacy (wide), Sources (wide), Contact
  footer/site-footer.tsx     # the four links, on every page (src/app/[locale]/layout.tsx)
src/features/results/marks/marks.ts, index.ts  # + forgetMarks()
e2e/about.spec.ts, e2e/mock-api.mts            # a small API answering from 004's fixtures, for the server's own requests
```

- **A feature of its own**, `about`, its pages imported by thin route files (`AGENTS.md`). The links are site-shell's (`nav-items.ts` says each page's feature adds its link there).
- **Forgetting.** `006`'s marks module gains `forgetMarks()`: removes `indudex:seen` and `indudex:opened` (each call guarded), empties what it holds for the page, and tells its subscribers, so a card drawn as viewed redraws; `results/index.ts` exports it. The privacy page imports it from there.
- **Facts the scrapper owns.** `site-facts.ts` writes the contact address, the User-Agent and the directory's path as indudex-scrapper's `crawl-core/run.ts` and `bot-signature.ts` have them; a unit test holds the User-Agent to its exact text, and the file says to change both together.

## 3. The pages

- **Static where they can be.** Privacy, contact and our bot render at build (`setRequestLocale`, `generateStaticParams` from the layout). Sources is rendered on the server and revalidated every 10 minutes (`export const revalidate = 600`, the previous caching model: this project does not turn on Cache Components), so its table is in the HTML and follows the pile without a request per visit; the API not answering renders "The pile is not published yet." (not an error page) and is retried at the next revalidation.
- **The server's API client.** `src/lib/api/server.ts` (`import "server-only"`) makes an openapi-fetch client on `process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL`: inside Docker the browser's address (`http://localhost:4000`, or the public one) is not the API's address from the web's container. `API_URL` is a runtime variable (not inlined); indudex-api's `docker-compose.yml` gains `API_URL: http://api:4000` for `web` (T007, in that repo).
- **Words.** An `About` namespace: each page's title, lead and lines, the legacy's English (with "Cloudflare Pages" now "the site's own server, through Cloudflare") and its Spanish and Catalan (`app/lib/{es,ca}.ts` have every line; the changed small print translated anew). Links inside a line are next-intl rich text (`<link>…</link>`), so `messages.test.ts` holds every translation to its tags.
- **The rebuilt time.** `rebuilt-at.tsx` formats `generated_at` with `Intl.DateTimeFormat(locale, { day, month, hour, minute, timeZoneName })`: in `Europe/Madrid` on the server and in the first render, in the reader's zone after hydration (`useSyncExternalStore`, as `CLAUDE.md` asks of anything only the browser knows).
- **Contact.** The `mailto:` link's HTML written by the page itself with every character of the address as a numeric reference, inside a `<span dangerouslySetInnerHTML>`; a unit test decodes it back.

## 4. The key directory (FR-6)

- `src/app/.well-known/http-message-signatures-directory/route.ts`: `GET` reads `BOT_SIGNING_KEY` at each request (no key, or one that does not parse: 404 `{ "error": "no-key" }`, the reason logged once), and answers `directoryAnswer(key, authority, Date.now())`: the body `{"keys":[{kty,crv,x,kid}]}`, `Content-Type: application/http-message-signatures-directory+json`, `Cache-Control: public, max-age=30`, `Signature-Input: binding0=("@authority";req);created=…;expires=…+300;keyid="…";alg="ed25519";tag="http-message-signatures-directory"` and its `Signature`, signed now (the legacy signed ahead for every half minute because a Pages Function could not hold the key; this server can). The authority is the request's `Host`. `export const dynamic = "force-dynamic"`, Node runtime.
- The proxy's matcher already skips paths with a dot, so `/.well-known/…` never gets a locale prefix.
- `signing.ts` and `directory.ts` start with `import "server-only"`: a Client Component that imported them would fail the build, and the key is read from `process.env` on the server only. A test builds the site and searches `.next/static` for the key's text (T004).

## 5. Links (FR-7)

- `nav-items.ts`: Privacy (`wide`), Sources (`wide`), Contact, as the legacy's `SiteNav`; `NavLink` already marks the current page.
- `site-footer.tsx`: a `<footer>` with a `<nav aria-label>` of the four links, small, wrapping, 44 px targets on a phone; the layout renders it after `main` on every page (the 404 too).

## 6. Test strategy

- **Unit:** `forgetMarks` (both keys gone, the page's marks emptied, subscribers told, a throwing storage); `forget-button` (says "Olvidado."); `signing` and `directory` (with a key made by `generateKeyPairSync`: the JWK and its thumbprint as RFC 8037's example gives, the signature base and a signature that `crypto.verify` accepts with the public key, `created` the given time, `expires` 300 s on); the route (404 without a key, 200 with one: type, cache, headers); `rebuilt-at` (Madrid first, then the reader's zone); the contact link decoded back to the address; `site-facts` (the User-Agent's exact text); the pages in Spanish (lines, the sources' table from a given index, a source without a web address unlinked, no pile).
- **e2e (`e2e/about.spec.ts`):** `e2e/mock-api.mts` started by Playwright as a second web server on port 4100 (004's fixture index, or 503 when asked to be down), the site built with `API_URL=http://localhost:4100`; per size: each page in English with its title; `/es` and `/cat`; `/about/our-bot` redirected to `/en/about/our-bot`; the sources' table in the server's HTML; Forget clears a viewed card (mark one through the results, forget, search again); the header's links by width and the footer's four; no horizontal scroll at 360 px; axe light and dark on each page. The key directory with a test key given to the build's server (`BOT_SIGNING_KEY` in the web server's env), its signature verified.

## 7. Documentation updates

- `CLAUDE.md` (the feature, the route handler, `API_URL` and `BOT_SIGNING_KEY` and where each is read), `MEMORY.md`, `features/README.md` (done), the `Dockerfile`'s comments (both runtime variables), `.env.example` if the repo has one; indudex-api's `docker-compose.yml` (`API_URL`, `BOT_SIGNING_KEY` passed through).

## 8. Decisions

- 2026-12-04 (owner): Cloudflare's proxy, its security cookie and Web Analytics; the key directory served by the web; the Index's lines with 010; the legacy's header links and a footer.
- Plan: the directory signed at each request, not ahead. Why: the server holds the key; one signature per request is cheaper than the legacy's 11,520 proofs and never runs out after four days.
- Plan: sources rendered on the server and revalidated every 10 minutes. Why: the credits are in the HTML (licences ask for visible credit; search engines read it), and the pile changes every few hours.
- Plan: a small mock API for e2e. Why: Playwright's `page.route` sees only the browser's requests, and the sources page asks the API from the server.
