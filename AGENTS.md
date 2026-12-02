<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Indudex Web — agent guide

> Content outside the `nextjs-agent-rules` block above is project-owned. `next dev` only rewrites what is between its markers.

## What this is

Indudex is a free, public job portal for **engineers and technicians in Europe** (engineering and other technical careers). This repository is **only the frontend** (`indudex-web`).

It is a rewrite of the monolith [`JustJans/indudex`](https://github.com/JustJans/indudex), which mixed the web app (`app/`), the crawler/pile builder (`builder/`) and ops scripts (`ops/`) in one poorly structured codebase. The rewrite splits it into:

- **Frontend** — this repo: Next.js App Router UI.
- **Backend** — two sibling repos: `indudex-api` (Hono): the read-only REST API this repo talks to; and `indudex-scrapper`: the crawler and the processor that builds the pile and owns the catalogues.

Use the legacy repo as the **behavioral reference** (what the product does and how matching works), not as code to copy: it is being restructured precisely because its structure is bad.

## Memory

`MEMORY.md` (repo root) is the project's working memory: current state, decisions taken and mistakes to avoid.

- At the start of a task, read `MEMORY.md` to learn the state of the project and the decisions already taken.
- At the end of a task, update it: current state, important decisions (with their why) and mistakes to avoid. Do it in the same commit as the change.
- Keep it short (about 50 lines at most): summarise or delete whatever no longer adds anything.
- If something becomes a permanent rule, propose moving it to `AGENTS.md` instead of leaving it in the memory.
- Never store sensitive data in it (keys, tokens, personal data).

## Rules

- Read `docs/constitution.md` and the feature's spec, plan and tasks (`features/NNN-<feature>/`) before touching code.

## Features

- Work is organised by feature. `features/NNN-<feature>/` holds `spec.md` (what and why, written with `/spec`), `plan.md` (how, generated from the spec) and `tasks.md` (generated from the plan). `NNN` is the order in which the features must be built (`001`, `002`, ...); `features/README.md` lists every feature with its status and explains the order. A feature starts when the ones before it are closed.
- Code is **feature-first**: each feature's code lives in `src/features/<feature>/` (the name without the number) (components, hooks, logic and their tests). Route files in `src/app/[locale]/` stay thin: they import the feature's page and do nothing else. What two or more features use lives in `src/shared/`, and moves there only when a second feature needs it.
- A feature imports another feature only through its public entry, `src/features/<feature>/index.ts`, never a file inside it (the owner, 2026-12-02: the search page of `005` reads `004`'s `useOfferPile`); what several features build on and no feature owns moves to `src/shared/` (the plate). `src/shared/` imports no feature and no route. ESLint checks both (`import/no-restricted-paths` in `eslint.config.mjs`).
- **Folder size: keep folders readable.** When a folder holds more than 12 files (tests included), group the files that belong together into subfolders named by what they share (e.g. `header/`, `theme/`, `language-menu/`), with each test next to its module. Do it in the change that crosses the limit, as a commit of its own, and update the imports and every path in the docs (`CLAUDE.md`, the features' plans and tasks). Exceptions: folders of one kind of file keyed by name (one per language, source or adapter, e.g. `adapters/<id>/`), copies that mirror another repository's layout on purpose (`legacy/`), generated folders, and the repo root's tool configuration.

## Non-negotiable product rules

These carry over unchanged from the legacy product. Do not weaken them without an explicit decision from the owner.

1. **No accounts, no email, nothing stored about the user.** No sign-up, no login, no server-side user profiles, no third-party tracking.
2. **The CV never leaves the browser.** It is read and parsed client-side to tick occupations, degrees and languages. Never send the file or its text to the backend or any other service.
3. **The "plate".** The user's whole filter profile is packed into a short code that lives after the `#` of the URL, so it can be copied, pasted and bookmarked. The hash is never sent to the server by the browser — keep it that way. The same plate must work in every locale, and the encoding must stay backward-compatible (old plates must keep decoding).
4. **Expired adverts are hidden**, and the UI says when the offer pile was last rebuilt.
5. **Source attribution is shown** as each source's licence requires (e.g. "Jobs by Adzuna").

## Frontend / backend boundary

- The FE **never** crawls sources, builds the pile, deduplicates or translates adverts. That is the backend's job (legacy `builder/`).
- The FE consumes the backend only through its REST API, via the single client in `src/lib/api/client.ts` (`api.GET("/health")` and so on). Do not scatter `fetch` calls to the API across components.
- The API is **hybrid**: the pile as JSON shards (by locale, occupation family and country) + index + metadata, which the client downloads selectively and filters locally; plus regular endpoints for catalogues, advert detail, sources and pile status.
- **Adverts come already translated** into every locale (`en`, `es`, `ca`). Always request the data for the current locale, and never translate adverts in the browser. An advert keeps the same id in every locale, so switching language keeps the same results and the same plate.
- **Contract**: the backend's Zod schemas (`@hono/zod-openapi`) generate an OpenAPI spec. The FE generates its types and client from it with `openapi-typescript` + `openapi-fetch`. The generated types live in `src/lib/api/schema.d.ts` (committed, never edited by hand); regenerate them with `pnpm api:types` whenever the API changes. Never hand-write API types, and there is no shared types package.
- **Base URL**: `NEXT_PUBLIC_API_URL` (public, because the browser downloads shards directly). Defaults to `http://localhost:4000`; see `.env.example`.
- Anything derived from the CV or the plate is computed on the client.

## Internationalization

- Locales: **`en`, `es`, `ca`**, every one with a URL prefix: `/en/...`, `/es/...` and `/cat/...`. Catalan's locale code is `ca` (the valid language tag, used by `Intl` and `<html lang>`), while its URL prefix stays `/cat` as on the legacy site. Use `ca` everywhere in code and data; only the URL says `cat`.
- Library: **next-intl**; all routes live under `src/app/[locale]/`. Use `Link`, `redirect`, `useRouter` and friends from `@/i18n/navigation`, not from `next/link` / `next/navigation`, so the locale prefix is kept.
- No hardcoded user-facing copy in components: every string goes through next-intl messages, and every key must exist in all three locales.

## Conventions

- **English everywhere**: code, identifiers, comments, docs, commit messages, PR descriptions.
- **UI copy is written in English first**: `messages/en.json` is the source of truth, and `es`/`ca` are translations of it. New copy is added in English, then translated.
- **Simple code**: prefer the plainest solution that works; no abstractions until a second real use needs them. Use descriptive names (no cryptic abbreviations). Comment only where it adds something the code cannot say, such as _why_ a non-obvious decision was made, never _what_ the next line does.
- **Clean, responsive design**: every new screen must look and work well on mobile, tablet and desktop. Build mobile-first with Tailwind breakpoints, avoid horizontal scrolling and fixed widths, and keep touch targets comfortable. Check all three sizes before calling a screen done.
- TypeScript in strict mode; import from `src` via the `@/*` alias.
- Server Components by default. Add `"use client"` only where needed — notably CV reading, the plate codec and client-side filtering.
- Deployment target is a **self-hosted Node server**: Docker running `next build` + `next start` (not `output: "standalone"`, which breaks the `/cat` prefix). Do not rely on Vercel-only features.
- Formatting with **Prettier**, linting with **ESLint**; a pre-commit hook and CI enforce both, plus type-checking and tests.
- Testing: **Vitest + Testing Library** for unit/component tests (`src/**/*.test.ts(x)`, next to the code they test), **Playwright** for end-to-end (`e2e/`). The plate codec and matching logic must have unit tests, including decoding of legacy plates. Vitest cannot render `async` Server Components: cover those with Playwright. Every new screen gets an e2e check, which runs on mobile, tablet and desktop sizes.

## Open decisions

Do not assume an answer to these; ask or leave a clear TODO.

- None at the moment.

## Decided

- **Matching engine** (legacy `app/lib/`: `codec`, `cv`, `query`, `search`, `gates`, `titles`, …): **ported to TypeScript inside this repo**, feature by feature (`003-plate`, `004-offer-pile`, `007-cv-reader`), not extracted into a shared package (owner, 2026-11-29). The processor in indudex-scrapper keeps its own copy of the title rules: when one side changes them, change the other the same way.
