# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Read `AGENTS.md` first.** It holds the product context, the non-negotiable product rules (privacy, CV never uploaded, the URL-hash "plate"), the FE/BE boundary, i18n rules and open decisions. This file only adds Claude Code specifics and does not repeat them.

## Status

Frontend of Indudex (job portal for engineers and technicians in Europe), rewritten from the monolith [`JustJans/indudex`](https://github.com/JustJans/indudex). Built so far: i18n (`001-localization`), the site shell (`002-site-shell`: header, language menu, theme, page frame, 404), the plate (`003-plate`: the profile code, in `src/shared/plate/`), the search engine (`004-offer-pile`: the pile from indudex-api, the legacy's matching, `useOfferPile`) the search page at `/[locale]` (`005-filters`: the bar, the distance, the Filters button and the panel, the status line) the results under it (`006-results`: the cards, Show more, the seen marks, the empty state, the update line) the CV reader (`007-cv-reader`: a CV read in the browser ticks occupations, degrees and languages) the first page (`008-home`: with nothing asked, the rolling offer count, How it works and the update line) and the about pages (`009-about`: privacy with Forget, sources, contact, our bot, IndudexBot's key directory, the header's links and a footer). Update this file as real architecture emerges.

## Core conventions

Full rules are in `AGENTS.md`. The ones to keep in mind on every change:

- Code and UI copy in English (`messages/en.json` is the source; `es`/`ca` are translations).
- Simple code, descriptive names, comments only where they add something.
- Read `MEMORY.md` at the start of a task and update it at the end (see "Memory" in `AGENTS.md`).
- Clean, responsive design: every new screen must work on mobile, tablet and desktop (mobile-first Tailwind).

## Commands

```bash
pnpm dev     # next dev (http://localhost:3000)
pnpm build   # next build
pnpm start   # serve the production build
pnpm lint        # eslint (flat config in eslint.config.mjs, eslint-config-next)
pnpm format      # prettier --write .   (format:check in CI)
pnpm typecheck   # next typegen && tsc --noEmit (bare tsc fails on a clean checkout: route types live in .next)
pnpm test            # vitest in watch mode
pnpm test:run    # vitest once (use this to verify a change)
pnpm exec vitest run src/i18n/messages.test.ts   # a single test file
pnpm test:e2e    # playwright: builds, serves on :3100, runs e2e/ on mobile, tablet and desktop
pnpm exec playwright test e2e/i18n.spec.ts --project=mobile   # one file, one size
pnpm api:types   # regenerate src/lib/api/schema.d.ts from http://localhost:4000/openapi.json (start indudex-api first: `pnpm dev` there)
```

Before calling a change done, run what CI runs: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` (and `pnpm test:e2e` for UI changes).

Tooling:

- **Package manager: pnpm only**, pinned with `packageManager` in `package.json` (as in indudex-scrapper). Never run `npm install`: it would write a `package-lock.json` next to `pnpm-lock.yaml`. `pnpm-workspace.yaml` lists which dependencies may run install scripts (`allowBuilds`). In the strict pnpm layout next-intl cannot import `next/navigation` under Vitest, so `vitest.config.mts` inlines it (`server.deps.inline`).
- **Prettier** with default options plus `prettier-plugin-tailwindcss` (sorts Tailwind classes). `eslint-config-prettier` turns off ESLint rules that conflict with it; keep it last in `eslint.config.mjs`.
- **Pre-commit hook** (husky + lint-staged, config in `package.json`): ESLint and Prettier on staged files. Never bypass it with `--no-verify`.
- **CI** (`.github/workflows/ci.yml`): lint, format check, typecheck and unit tests; a separate Playwright job (report uploaded as an artifact when it fails); and a job that builds the Docker image without pushing it. Node version from `.nvmrc`.

Testing setup:

- `vitest.config.mts`: jsdom, the tsconfig aliases (`@/*`, `@messages/*`) resolved by Vite itself (`resolve.tsconfigPaths`; the `vite-tsconfig-paths` plugin was dropped on 2026-11-30), setup in `vitest.setup.ts` (jest-dom matchers + Testing Library cleanup).
- `playwright.config.ts`: three projects (`mobile` Pixel 7, `tablet` iPad Mini, `desktop`), all on Chromium, so only Chromium is installed (`pnpm exec playwright install chromium`). The web server is a production build on port 3100; locally it reuses one already running there.
- `src/i18n/messages.test.ts` fails if `es.json` or `ca.json` have different keys from `en.json`, or a translation drops or renames a rich-text tag (`<link>`) or placeholder (`{name}`) of its English message.
- e2e tests check accessibility with `@axe-core/playwright` (WCAG 2.2 AA) in light and dark (`e2e/site-shell.spec.ts`). `msw` + `openapi-msw` mock the API in unit tests (`createOpenApiHttp<paths>`, `server.listen({ onUnhandledFrame: "error" })`: msw 3's name). `src/lib/api/client.ts` looks `fetch` up at each call, or msw (installed later) would never see its requests.
- A client component that reads something only the browser knows (a stored choice, `localStorage`, the hash) must not render it before hydration ends, or React keeps the server's attributes: see `hydrated` in `src/features/site-shell/theme/theme-button.tsx`.

## Stack and conventions

- Next.js 16.4.5 (App Router, `src/app/`), React 19.3, TypeScript 5.9 (strict), Tailwind CSS v4.
- TypeScript stays on 5.9 for now: Next 16 declares `typescript@^5` and typescript-eslint supports `<6.1`. (indudex-api uses TypeScript 7 with oxlint instead.) Upgrade once both support 7.
- **This Next.js version has breaking changes versus common training data.** Read the relevant guide in `node_modules/next/dist/docs/` (`01-app`, `02-pages`, `03-architecture`) before writing Next.js code, and heed deprecation notices. Example already in the repo: layouts and pages type props with the global `LayoutProps<"/[locale]">` / `PageProps<"/[locale]">` helpers instead of hand-written prop types. Another: `middleware.ts` is now `proxy.ts`. If `tsc` reports errors in `.next/types` or cannot find `LayoutProps`, use `pnpm typecheck`, which regenerates the route types first.
- Modules that must never reach the browser start with `import "server-only"` (Next 16 handles it without installing the package); so far `src/i18n/request.ts`. A Client Component that imports one fails the build.
- Path aliases: `@/*` → `./src/*`, and `@messages/*` → `./messages/*` (so a file can be moved without its messages import breaking; `src/i18n/request.ts` keeps its relative dynamic import, which the bundler resolves per locale).
- Tailwind v4 is wired through Turbopack in `next.config.ts` (`turbopack.rules` runs `@tailwindcss/turbopack` on `*.css`), not via a PostCSS config. Tokens in `src/app/globals.css`: the legacy's palette carried by shadcn's names (`background`, `foreground`, `primary` = the brand blue, `muted`, `accent` = the hover tint, `border`, `ring`…), plus the legacy's own (`brand-100…900`, `n-100…800`, `hair`, `press`, `logo-top`/`logo-mid`, `shadow-pop`) and the `page` (1200 px) and `text` (640 px) containers. The dark tokens are written twice (under `.dark`, and under `prefers-color-scheme: dark` for `:root:not(.light, .dark)`, so pages without scripts follow the system); `src/app/globals.test.ts` keeps the copies equal. `dark:` is a custom variant matching both. In Tailwind 4, `max-[360px]` means narrower than 360 px.
- Fonts: the legacy's Barlow (text, `font-body`/`font-sans`), Barlow Condensed (brand and capitals, `font-head`/`font-heading`) and Archivo (titles and counts, `font-wide`, with `stretch-display`/`stretch-figure`), loaded with `next/font/google` in `src/app/fonts.ts` (downloaded at build, served by the site: no request to Google) and put on `<html>` by `src/app/[locale]/layout.tsx`.
- i18n: next-intl 4. Locales `en` / `es` / `ca`, URL prefixes `/en`, `/es`, `/cat` (set in `src/i18n/routing.ts`). Wiring:
  - `src/proxy.ts` runs the next-intl middleware: redirects `/` by `Accept-Language`, and unknown prefixes to `/en/...`.
  - `src/i18n/request.ts` loads `messages/<locale>.json`; `next.config.ts` wraps the config with the next-intl plugin.
  - `src/app/[locale]/layout.tsx` is the root layout: validates the locale, sets `<html lang>` and wraps the app in `NextIntlClientProvider`.
  - `src/global.d.ts` types locales and message keys from `messages/en.json`, so a missing key is a type error.
  - Every page and layout calls `setRequestLocale(locale)` so it can render statically.
  - Check next-intl's docs for the installed version before changing this setup.
- Deploy: self-hosted, `Dockerfile` runs `next start` with production dependencies only. **Do not switch to `output: "standalone"`**: its server re-runs next-intl's `/cat` → `/ca` rewrite as an external request when the Host is a real domain, and `/cat` redirects to `/en/ca` (verified with Next 16.4.5). `NEXT_PUBLIC_API_URL` is a build argument because it is inlined into the bundle; `API_URL` (the API from the web's server) and `BOT_SIGNING_KEY` (the key directory) are read at runtime. API + web together: `docker-compose.yml` in indudex-api.
- UI components: **shadcn/ui** (style `base-nova`, on **Base UI**). `components.json` points its aliases at `src/shared`, so `pnpm dlx shadcn@latest add <component>` writes to `src/shared/ui/`; the components are our code (edit freely; `DropdownMenuLinkItem` was added by us). They import `cn` from the `cn` package (shadcn's own, replacing `clsx` + `tailwind-merge`); `src/shared/lib/utils.ts` re-exports it. Icons: `lucide-react`.
- Theme: `next-themes` (`src/features/site-shell/theme/theme-provider.tsx`) puts `light`/`dark` on `<html>` before the first paint and keeps the visitor's choice in `localStorage`; `<html>` has `suppressHydrationWarning` for it.
- The search page (`src/features/filters/`, spec in `features/005-filters/`): `index.ts` exports `SearchPage`, which the route `src/app/[locale]/page.tsx` renders. `search-page.tsx` composes `bar/` (the words, Search with `pushHash`, a pasted plate, the distance pill), `panel/` (`useFilters`, the folding `Section`s, `CodeRow`, `useSearchChoices`: a choice searched on close, Search, or 400 ms after the last change over results), `places/` (the legacy's area rules, `area-lists.ts`), `occupations/`, `choices/` and `status-line.tsx`, over `@/features/offer-pile`'s `useOfferPile` and address helpers, and renders `@/features/results`' `Results` under the status line. Its `committed` ref holds the last search asked for (a Search first puts it back on the current entry, then pushes its own, so Back returns to the previous search). Anything that writes the address passes `null` as the history state, never `history.state`: Next's patched `replaceState` ignores a write carrying its own state (`__NA`) and later writes its older address back. A Base UI checkbox is not a native input: `panel/tick-row.tsx` names it with `aria-labelledby`. Tests render with `test-render.tsx` (the page's messages) and read 004's fixtures from disk through `test-pile.ts` (a test may not import another feature's files); `e2e/api-fixtures.ts` (`serveApi`) answers `http://localhost:4000` with `page.route` from the same fixtures for every spec (Playwright loads specs as CommonJS: paths from `process.cwd()`, not `import.meta`).
- The about pages (`src/features/about/`, spec in `features/009-about/`): `index.ts` exports `PrivacyPage`, `SourcesPage`, `ContactPage`, `OurBotPage` (routes `src/app/[locale]/about/{privacy,sources,contact,our-bot}/page.tsx`) and `directoryResponse` (route `src/app/.well-known/http-message-signatures-directory/route.ts`, outside the locales: the proxy's matcher skips paths with a dot). `site-facts.ts` repeats indudex-scrapper's contact address and User-Agent word for word (change both together). Privacy's Forget calls 006's `forgetMarks()`. Sources is a Server Component revalidated every 10 minutes, reading `/pile` through `src/lib/api/server.ts` (`serverApi()`, `server-only`, `API_URL` else `NEXT_PUBLIC_API_URL`: inside Docker the browser's address is not the API's); its rebuilt time is Europe/Madrid in the HTML and the reader's zone after hydration. Contact writes the address as character references. `key-directory/` (`server-only`): the scrapper's `signingKey`, `thumbprint` and `signed` copied; the directory is signed at each request with `BOT_SIGNING_KEY` (read at runtime; 404 without it). Links: `nav-items.ts` (Privacy and Sources from `md`, Contact always) and `site-shell/footer/site-footer.tsx` (the four, every page). Vitest aliases `server-only` to Next's empty module. e2e: `e2e/mock-api.mts` is Playwright's first web server (port 4100) for the server's own requests, and the site's server gets `API_URL` and RFC 8037's example key as `BOT_SIGNING_KEY`.
- The first page (`src/features/home/`, spec in `features/008-home/`): `index.ts` exports `OfferCount` and `HowItWorks`; 005's `search-page.tsx` draws them, and 006's `UpdateLine` (exported by `results/index.ts`), while `firstPage`: an address with no plate, words, `all` or areas, whatever the search is doing (so the server's HTML has them and nothing blinks as the pile arrives), or 004's `nothing-asked` (an empty plate). `roll.ts` is the legacy's rolling count (figures turning in columns, landing left to right; nothing under reduced motion), its CSS (`roll__*`, `@keyframes roll-turn`) in `globals.css`; `rolling-number.tsx` leaves the span's figures to it. `how-art.tsx`: the legacy's three SVGs on the site's tokens. `HowItWorks` has no `"use client"`.
- The CV reader (`src/features/cv-reader/`, spec in `features/007-cv-reader/`): `index.ts` exports `useCvReader`, `CvButton`, `CvLine`, `CvDrop`; 005's `search-page.tsx` holds the reading (the drop target on the page, the line under the bar while the panel is closed) and `filter-panel.tsx` shows the button and the line beside Clear. `read/`: `fold.ts` (Argus's), `title-rules.ts` (the legacy's `app/lib/titles.ts` copied whole: keep it in step with indudex-scrapper's `gate/titles/title-rules.ts`), `read-cv.ts` (the legacy's `readCv`: degrees, languages, up to four families), `file-text.ts` (type and 20 MB checked before reading; `pdfjs-dist` imported only for a PDF, its worker a module `Worker` from `new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)`, first ten pages), `suggest.ts` and `read-worker.ts` (the titles downloaded as text on the page, `/pile/{version}/catalogues/family-titles.json`, once per version; parsed, indexed and read in a module Web Worker, on the page's thread where there is no `Worker`, as in jsdom). `use-cv-reader.ts`: the states, the ticks applied through the filters' `choose` (searched as any choice), Undo while the three lists are what the reading left. Nothing of the file or its text is sent or kept. `test-fixtures/`: the scrapper's real `family-titles.json` (`node scripts/cv-titles.mts <scrapper checkout>`) and CVs written byte by byte by `node scripts/cv-pdfs.mts` (no PDF tool needed; a protected PDF through the standard security handler); Prettier skips the folder. `e2e/cv-reader.spec.ts` checks every request of a reading.
- The results (`src/features/results/`, spec in `features/006-results/`): `index.ts` exports `Results` (the list or the empty state, the `dbg` box, the update line) and `OfferCard` (for 008). `card/` (title with Show original/Untranslated, the meta line with the town to Google Maps, the tags with the source credited as its licence asks, Details opened also by a click on the card, Share), `list/` (forty at a time; `useAutoPress` presses Show more one screen ahead with an `IntersectionObserver`), `empty/`, `words/` (pure: `card-words.ts`, `reasons.ts` typed by 004's `Stop` so a code without words does not compile, `tools.ts` copied whole from the legacy), `marks/` (the legacy's keys: `localStorage` `indudex:seen`, `[id, day]` pairs, the last 3,000 for 90 days; `sessionStorage` `indudex:opened`, the last 50 open cards; every call guarded, read through `useSyncExternalStore` with nothing marked on the server). Country and language names: `src/shared/labels.ts` (Catalan falls back to Spanish, then English). Counts are formatted with `useGrouping: "always"` (Spanish otherwise leaves 1234 ungrouped; the legacy grouped it).
- The search (`src/features/offer-pile/`, spec in `features/004-offer-pile/`): `index.ts` exports `useOfferPile(locale)` and the state's types only. `pile/pile-files.ts` is the feature's one door to the API (each answer typed with the API's named schema: openapi-fetch widens tuples); `search/run-search.ts` (`createOfferSearch`, outside React) runs a search from the address; `judge/`, `words/`, `shards/`, `narrow/` are the legacy's rules ported, `argus/` Argus v1.11.0's title filter copied whole (MIT, in Argus's layout, Prettier skips it). The matcher `modern-ahocorasick` (the legacy's, 3.3.0) is imported only dynamically, when words are typed. `test-fixtures/` holds a real pile from indudex.com and the legacy's own answers over it (`legacy-golden.json`, held by `legacy-golden.test.ts`); its `README.md` says how each file was made (Prettier skips the folder).
- The plate (`src/shared/plate/`, format in `docs/plate-format.md`): `encodePlate`/`decodePlate` in `codec.ts` write and read the legacy's version 6 byte for byte (`format/`: base64url, CRC-16, byte writer and reader; `profile.ts`: the profile and its normalising rules); `address/`: the plate in the `p` part after `#` (`writePlate` uses `replaceState` and fires `hashchange`), `usePlate`, a pasted plate. The catalogue ids it names by position come from `004-offer-pile` (tests use `test-fixtures/catalogue-ids.json`). `test-fixtures/legacy-plates.json` holds plates made by the legacy's own code; regenerate it with `node scripts/legacy-plates.mts <checkout of JustJans/indudex>` when the format or the catalogues change (Prettier skips it).
- Not found: `src/app/[locale]/[...rest]/page.tsx` calls `notFound()` and `src/app/[locale]/not-found.tsx` shows the 404 in the prefix's language. With Next 16.4.5 the server answers 404 with an empty error shell and the browser renders the page (also in a bare Next app; details and the setups tried in `features/002-site-shell/plan.md`). A not-found under `[locale]` cannot export metadata: its `<title>` is rendered by React.
- `AGENTS.md` has a block managed by `next dev` between `nextjs-agent-rules` markers; edit only outside it, and commit it rather than deleting it.

## Intended structure

Feature-first (rules in `AGENTS.md`, "Features"). Partly created (`src/features/site-shell`, `src/shared/plate` (moved from `src/features/plate` by 004, which needs it too), `src/shared/{ui,lib,page}`) — adjust here when it changes:

```
features/NNN-<feature>/    # spec.md, plan.md, tasks.md; features/README.md is the index
src/
  app/[locale]/        # routes only, one segment per locale; each route file imports its feature's page
  features/<feature>/  # one folder per feature, e.g. offer-pile/, filters/, results/, cv-reader/
  shared/              # what two or more features use: plate/ (the profile code), ui/ (shadcn), lib/utils.ts (cn), page/ (TextColumn, PageTitle, PageHead), labels.ts (country and language names), use-location-hash.ts (the part after `#`, kept up to date)
  lib/api/             # client.ts (openapi-fetch) + schema.d.ts (generated) — the only way to call indudex-api
  i18n/                # next-intl routing, navigation and request config
  proxy.ts             # next-intl locale middleware
messages/              # en.json, es.json, ca.json
```

## Legacy reference

When reproducing behavior, consult the legacy repo (`JustJans/indudex`) rather than guessing:

- `app/lib/codec.js` — plate encoding/decoding (must stay compatible).
- `app/lib/cv.js` — in-browser CV reading.
- `app/lib/query.js`, `search.js`, `gates.js`, `titles.js`, `distance.js` — filtering and matching rules.
- `app/lib/i18n.js` and `app/lib/{es,ca,de,fr,...}.js` — existing copy and translations.
- `builder/` — backend concern; read only to understand the data shape the FE will receive.
