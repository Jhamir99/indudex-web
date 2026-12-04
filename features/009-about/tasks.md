# Tasks: About pages

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency and have a verifiable "Done when". Every task ends with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` green, run with `&&` and no pipe; tasks with a screen also `pnpm test:e2e`.

**Depends:** `002-site-shell`, `006-results` (done).

## Part A — The pages

- [x] **T001 — Privacy and forgetting** · FR: FR-1, FR-2, FR-8 · Depends: —
      Done when: `results` exports `forgetMarks()` (both keys removed, the page's marks emptied, subscribers told, storage guarded) with its tests; `about/privacy-page.tsx` and `forget-button.tsx`; the route `src/app/[locale]/about/privacy/page.tsx` with its title; the `About` messages for the privacy page (the legacy's lines, the small print rewritten for the own server behind Cloudflare, rich-text links); tests in Spanish: the lines, Forget says "Olvidado." and a card drawn as viewed is drawn plain after it.
      2026-12-04: done. `results` exports `forgetMarks()` and `SEEN_DAYS`: both keys removed (each call guarded), the page's marks emptied, subscribers told; tests: a mark shown by `useSeen` redraws as not seen, nothing comes back on a reload, a refusing storage still forgets the page's. `about/privacy-page.tsx` (Server Component), `forget-button.tsx` (client, `role="status"`), `site-facts.ts` (contact, User-Agent, directory path, robots lines; brought forward from T002, the privacy page needs the address), `index.ts`; the route `src/app/[locale]/about/privacy/page.tsx` with `generateMetadata` ("Privacy · Indudex"). `About` messages: the legacy's lines and translations; the seen line now names the cards left open in the tab too, and the small print says "Indudex's own server through Cloudflare" (new Spanish and Catalan for both); its links as rich-text tags (`<logs>`, `<mail>`), Cloudflare's policy in the reader's language. Tests in Spanish: the four lines, the two links, Forget saying "Olvidado." with both keys gone (a viewed card's redraw is the e2e's, T006: the test may not render 006's card from here).
- [ ] **T002 — Contact and our bot** · FR: FR-1, FR-4, FR-5, FR-8 · Depends: T001
      Done when: `site-facts.ts` (contact, User-Agent, directory path, with the note to keep them in step with indudex-scrapper); `contact-page.tsx` (the address as character references) and `our-bot-page.tsx`; their routes and titles; `/about/our-bot` without a prefix leads to `/en/about/our-bot`; messages; tests: the User-Agent's exact text, the contact link decoded back to the address and absent as plain text, the bot page's parts in Catalan.
- [ ] **T003 — Sources** · FR: FR-1, FR-3, FR-8 · Depends: T001
      Done when: `src/lib/api/server.ts` (server-only, `API_URL` else `NEXT_PUBLIC_API_URL`); `sources-page.tsx` (rendered on the server, revalidated every 10 minutes) and `rebuilt-at.tsx`; its route and title; the credits' messages (rich-text links); tests: the table from a given index in Spanish, a source without a web address unlinked, a source without credit, no pile ("not published yet"), the rebuilt time in Europe/Madrid then in the reader's zone.

## Part B — The key directory

- [ ] **T004 — IndudexBot's key directory** · FR: FR-6 · Depends: T002
      Done when: `key-directory/signing.ts` and `directory.ts` (server-only, the scrapper's code copied) and the route `src/app/.well-known/http-message-signatures-directory/route.ts`; tests: the JWK and thumbprint of RFC 8037's example key, a signature `crypto.verify` accepts, `created` the request's time and `expires` 300 s on, the route's 404 without a key (and with an unreadable one) and its 200 with the type, the cache header and the signature headers; a built site's `.next/static` holds no part of a test key.

## Part C — Links, end to end, close

- [ ] **T005 — Header and footer** · FR: FR-7 · Depends: T001, T002, T003
      Done when: `nav-items.ts` lists Privacy and Sources (wide) and Contact; `site-footer.tsx` with the four links is on every page (the layout); site-shell's tests and e2e updated (the menu still fits one line at 320 px); tests: the footer's four links in Spanish, the current page marked.
- [ ] **T006 — End to end** · FR: FR-1 to FR-8 · Depends: T004, T005
      Done when: `e2e/mock-api.mts` runs as Playwright's second web server and the site's server reads it through `API_URL`; `e2e/about.spec.ts` passes on mobile, tablet and desktop: each page and its title, `/es` and `/cat`, the redirect of `/about/our-bot`, the sources' table in the server's HTML, Forget clearing a viewed card, the header's links by width and the footer's four, the key directory with a test key verified, no horizontal scroll at 360 px, axe light and dark on each page.
- [ ] **T007 — Close** · FR: all · Depends: T006
      Done when: `CLAUDE.md`, `MEMORY.md`, `features/README.md` (done), the `Dockerfile`'s notes on `API_URL` and `BOT_SIGNING_KEY`; indudex-api's `docker-compose.yml` passes both to `web` (a commit there, the owner asked before pushing); every check, e2e included, green.
