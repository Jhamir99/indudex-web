# MEMORY

Working memory of indudex-web. Rules for keeping it: see "Memory" in `AGENTS.md`. Last updated: 2026-12-03.

## Current state

**Built**

- Next.js 16 App Router, Tailwind v4, next-intl (`en`, `es`, `ca` under `/en`, `/es`, `/cat`; message keys kept identical by a test).
- API client `src/lib/api/client.ts` (openapi-fetch), types from indudex-api's `/openapi.json` (`pnpm api:types`, run with indudex-api's `pnpm dev`): `/pile`, a version's files and catalogues.
- Site shell (`002`, done 2026-11-29): header, language menu keeping the `#`, theme, 404; the legacy's look on shadcn's tokens.
- Plate (`003`, done 2026-12-02), in `src/shared/plate/`: the legacy's code v6 byte for byte, in the address's `p`.
- Search engine (`004`, done 2026-12-02): `useOfferPile(locale)`; held to the legacy's own answers over indudex.com's files (24,426 verdicts, 0 different).
- Search page (`005`, done 2026-12-03) at `/[locale]`: the bar, the distance, the Filters panel, the status line.
- Index (`010`, done 2026-12-04): countries, companies (employers and the open registers'), search, order and places in the address, each company's panel (popover or bottom sheet), the employer's link from every card, the Index's lines on privacy and contact; served by indudex-api's `005-company-directory` (PR #3, the types generated against its branch) with the scrapper's `020` activities.
- About (`009`, done 2026-12-04): privacy (Forget clears the seen and opened marks), sources (the pile's sources from the API on the server, revalidated every 10 minutes, and the legacy's credits), contact, our bot, IndudexBot's key directory signed at each request, the legacy's header links and a footer with the four.
- Home (`008`, done 2026-12-04): with nothing asked, the search page shows the rolling offer count (the legacy's `roll.ts`), How it works with the legacy's drawings, and the update line; not the newest offers' cards, the top employers and groups or the backdrop (owner).
- CV reader (`007`, done 2026-12-04): a PDF or text CV (up to 20 MB) chosen in the panel or dropped on the page is read in the browser and ticks up to four families, its degrees and languages, with Undo; the job titles from indudex-scrapper's `019-cv-titles` through indudex-api's `004-cv-titles`; read in a Web Worker (first reading 0.86 s with the CPU slowed four times, longest task 160 ms).
- Results (`006`, done 2026-12-03): the cards (town to Maps, employer as text until 010, Show original, Share, Details), forty at a time and more on scroll, the seen marks on this device, the empty state with `dbg`, the update line.
- Tooling: Vitest + Testing Library + msw, Playwright on mobile/tablet/desktop with axe, ESLint (feature boundaries), Prettier, husky, CI, Docker.

**Next**

- Next: the web's ten features are built. indudex-api's PR #3 (`005-company-directory`) to merge. What remains across the repos is to be asked of the owner in one round (see the batch preference).

## Decisions

- 2026-12-04 (owner, 010): all of the legacy's Index; the employer's link from every card; a popover beside the row and a bottom sheet on a phone; the API's directory as its 005 (offer detail 006); the activities published by the scrapper. Plan: places, option group, tick row and the contact address moved to `src/shared/`; the first search's cost moved into idle time rather than a Worker (the rows are objects with getters a Worker cannot take as they are).

- 2026-12-04 (owner, 009): the site behind Cloudflare's proxy with its security cookie and Web Analytics (injected by the proxy, no code here); the web serves IndudexBot's key directory; the Index's lines wait for 010; the legacy's header links and a footer with all four. Plan: the directory signed at each request (the server holds the key), the sources page server-rendered every 10 minutes, a mock API for e2e of the server's requests.

- 2026-12-04 (owner, 008): of the legacy's first page only How it works (with its drawings), the count rolling as the legacy's with what the project has, and the update line; no newest offers, top employers and groups, or backdrop, so the first page shows no real offer until a search.

- 2026-12-03 (owner, 007): PDF and text up to 20 MB, no Word or OCR; what a CV finds is added with Undo; "Read my CV" in the panel and a file dropped on the page; up to four families, never a specialty; the job titles are ESCO's and the families' own, published by the scrapper (never its national indexes' titles). Plan: the legacy's reader and title rules copied; the reading moved into a Web Worker when the first reading blocked the page for 500 ms (T008).

- 2026-12-03 (owner, 006): the town opens Google Maps, the employer waits for 010; "Show original" and "Untranslated" kept; the update line always, the warning past two days. Plan: the results are a feature of their own (`src/features/results/`) that 005's page renders; the legacy's storage keys and limits, so marks made on indudex.com keep working.

- 2026-12-02 (owner, 005): a feature may import another feature's `index.ts` (ESLint checks it); 005 builds the search page at `/[locale]`; the CV button waits for 007; a choice is searched as the legacy did. Plan: a Search adds a history entry, a tick or a key does not; the words are written after a 400 ms pause over a page of the whole pile (words alone, the newest), since 004 searches whenever the address changes.

- 2026-12-02 (owner, 004): the whole engine in 004 with no screen; Argus's title filter copied into TypeScript; `q`, `r`, `a`, `all`, `co`, `dbg` read with the legacy's names; a result's text folded in idle time, so the first word typed over a long list is as fast as the rest. Why: the screens of 005 and 006 build on one tested engine; the legacy's links keep working; typing over 20,000 offers took 250 ms on the first key on a slow phone.
- 2026-12-02 (004): the plate moved to `src/shared/plate/` (the search, the filters and the CV reader all use it; ESLint forbids importing another feature's code).

- 2026-12-02 (003): the plate decoder is stricter than the legacy's only on malformed plates (the extra flags byte must be `0x01` and last: zeros typed after a plate made the legacy read its checksum as flags), and a pasted text is a plate by its checksum, not its shape. No library or built-in for base64url (`Uint8Array.toBase64` reached every engine only in September 2025; revisit about March 2028). Why: details and measurements in `docs/plate-format.md` and the 003 plan.
- 2026-11-30 (owner): folders of more than 12 files are grouped into subfolders (rule in `AGENTS.md`, also in indudex-scrapper's); the site shell was the first. With it: the feature boundaries checked by ESLint, security headers on every response, the Docker image built in CI, an `@messages/*` alias, `server-only` on `i18n/request.ts`. Why: a project that is easy to read and review, and checks for what the docs only said.
- 2026-11-29 (owner): the matching engine is ported into this repo, feature by feature (`AGENTS.md`, "Decided"); the licences of 016's lists stay as in the legacy.
- 2026-11-29 (owner, 002): shadcn/ui on Base UI, components in `src/shared/ui`; the legacy's look, with Barlow and Barlow Condensed downloaded too (the legacy used them only where installed); theme choice kept in `localStorage`; flags in the language menu (flag-icons 7.6.0); nav links added by the features that build the pages. `react-aria-components` installed and removed (shadcn covers it). Why: the owner's choices on the four open points of the spec.
- 2026-11-29: the skip link moves the focus instead of going to `#main`. Why: `#main` replaced the hash, which holds the plate (the legacy had that bug).
- 2026-11-29: the web moved from npm to pnpm 12 (owner's decision, after pnpm had been run in the repo): `packageManager`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` (install scripts of next-intl's `@swc/core` and `@parcel/watcher` off: prebuilt binaries, extraction unused), CI with `pnpm/action-setup`, Dockerfile like the scrapper's. Why: one package manager for both repos.
- 2026-11-15: work organised by feature, like Session Recorder: `features/NNN-<feature>/{spec,plan,tasks}.md` with `features/README.md` as the index (numbered in build order; the code folders have no number), and feature-first code in `src/features/<feature>/` with thin route files and `src/shared/` for what two or more features use. The legacy web was split into 10 features (outline specs). Why: smaller specs closed one by one, code grouped by what it does (the legacy web was already organised this way).
- No `output: "standalone"`: it breaks the `/cat` → `/ca` rewrite (verified with Next 16.4.5).
- TypeScript stays on 5.9 until Next and typescript-eslint support 7.
- 2026-12-04 (owner): the Filters' minimum pay stays a number box (question closed).
- 2026-12-04 (owner, 011): an offer's page at `/<locale>/offer/<id>`, read on the server from indudex-api's `lookup/<n>.json` (indudex-scrapper 022: FNV-1a of the id modulo 4,096, the offers gone in the last 60 days beside); Share copies it. `SITE_URL` (runtime, default `https://indudex.com`) gives Open Graph's address.

## Mistakes to avoid

- A Client Component importing a feature's `index.ts` that also exports `server-only` code fails the build, not the tests (Vitest aliases `server-only` to an empty module): keep what clients need out of such an index, or in `src/shared/`.
- An axe run while a panel fades in measures blended colours: wait for `document.getAnimations()` to finish.
- Two inline links side by side on a phone need 24 px targets (WCAG 2.2), or axe fails `target-size`.
- next-intl sends every message with the page, so a string being in the HTML says nothing about it being shown: check what the page shows.
- Playwright's `page.route` sees the browser's requests only; a Server Component's fetch needs a real server (`e2e/mock-api.mts`).
- Deciding what the page shows from whether the pile is loaded makes it blink: between the pile arriving and the search's state catching up there is a render where both are out of step (found by 008's e2e under load). Key it on the address, or on the state alone.
- pdf.js 6 has no `PDFDocumentProxy.destroy()`: destroy the loading task (`getDocument(...)`).
- A Playwright run that hangs for minutes: a stale `next start` still holds port 3100 (the config reuses it). Free it first: `lsof -ti tcp:3100 | xargs kill`.
- `history.replaceState(history.state, …)` is a trap with the App Router: Next's patch skips a write carrying its own state (`__NA`), and its router later writes its older address back over ours. Pass `null` (found by logging history calls in e2e; it failed one run in four, only under load).
- A check script piped into `tail` (`sh ci.sh | tail`) hides its failure and the commit goes through (the hook only lints and formats): run checks without a pipe.
- openapi-fetch keeps the `fetch` of when the client was made: tests' msw is installed later, so `client.ts` looks it up at each call.

- Use `pnpm typecheck`, not bare `tsc` (route types live in `.next`).
- Never bypass the pre-commit hook with `--no-verify`.
- In Tailwind 4 `max-[N]` means narrower than N (the legacy's `max-[359px]` left 359 out).
- A constant exported from a `"use client"` file reaches a Server Component as a client reference, not a value: keep shared constants in a plain module (`main-id.ts`).
- next-themes knows a stored theme on the client's first render: read it only after hydration, or React keeps the server's attributes (found by e2e, not by jsdom).
- After experimenting with root files (`app/layout.tsx`…), stale route types under `.next/dev` break `pnpm build`: `rm -rf .next`.
- Never `npm install` here (pnpm only); `git add -A` after someone ran another package manager picks up its lockfile: check `git status` before committing.
