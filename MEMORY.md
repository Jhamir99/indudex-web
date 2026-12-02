# MEMORY

Working memory of indudex-web. Rules for keeping it: see "Memory" in `AGENTS.md`. Last updated: 2026-12-02.

## Current state

**Built**

- Next.js 16 App Router app with Tailwind v4 under `src/app/[locale]/`.
- i18n with next-intl: `en`, `es`, `ca` (URL prefixes `/en`, `/es`, `/cat`), middleware in `src/proxy.ts`, messages in `messages/*.json` with a test that keeps the keys identical.
- Typed API client `src/lib/api/client.ts` (openapi-fetch); types generated into `src/lib/api/schema.d.ts` (currently only `/health`). Base URL from `NEXT_PUBLIC_API_URL`.
- Site shell (`002-site-shell`, done 2026-11-29): header (brand, language menu with flags keeping the `#`, theme button), skip link, 1200 px page frame, `src/shared/page` headings, 404 in the address's language; the legacy's look (colours on shadcn's tokens, Barlow, Barlow Condensed, Archivo).
- Plate (`003-plate`, done 2026-12-02): the legacy's profile code at version 6, byte for byte (held to 267 plates made by the legacy's own code and its hand-written v2-v5 plates), in the address's `p` part; not decoded on a page yet. Format in `docs/plate-format.md`.
- Placeholder home page (its content is `008-home`).
- Tooling: Vitest + Testing Library, Playwright e2e on mobile/tablet/desktop with axe (`e2e/`), ESLint, Prettier, husky + lint-staged, GitHub Actions CI, Dependabot, Dockerfile, licence, README.

**Not built yet**

- Every feature from `004` on: CV reading, client-side matching and filtering, offer list and detail, filters UI, source attribution, "last rebuilt" notice, real API data (the API has no data endpoints yet).

**Next**

- `indudex-api` (sibling repo, github.com/Jhamir99/indudex-api) serves the pile since 2026-12-02 (its `002-published-dataset`): `GET /pile` → `{ version, index }`, then `/pile/{version}/offers/{file}`, `/words/{file}`, `places.json`, `regions.json`, `today.json`, cached for good; 404 `no-such-version` means read `/pile` again. Its `003-catalogues` serves each version's seven catalogues at `/pile/{version}/catalogues/{file}` (`families.json`, `occupations.json`, `countries.json`, `languages.json`, `degrees.json`, `seniority.json`, `vetoes.json`; indudex.com's are in the same order); the sources and their credit are in `/pile`'s index. `004-offer-pile` done (2026-12-02): the whole search engine, no screen; held to the legacy's own answers over real indudex.com files (24,426 verdicts, their order, the files chosen, 30 queries: 0 different). `005-filters` spec drafted 2026-12-02 (the search page at `/[locale]` with its bar and panel; the CV button waits for 007; a choice searched as the legacy did). Plan and tasks drafted (13 tasks; T001 lets a feature import another feature's `index.ts`, the owner's decision of 2026-12-02). Next: approve them, then build.

## Decisions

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

## Mistakes to avoid

- A check script piped into `tail` (`sh ci.sh | tail`) hides its failure and the commit goes through (the hook only lints and formats): run checks without a pipe.
- openapi-fetch keeps the `fetch` of when the client was made: tests' msw is installed later, so `client.ts` looks it up at each call.

- Use `pnpm typecheck`, not bare `tsc` (route types live in `.next`).
- Never bypass the pre-commit hook with `--no-verify`.
- In Tailwind 4 `max-[N]` means narrower than N (the legacy's `max-[359px]` left 359 out).
- A constant exported from a `"use client"` file reaches a Server Component as a client reference, not a value: keep shared constants in a plain module (`main-id.ts`).
- next-themes knows a stored theme on the client's first render: read it only after hydration, or React keeps the server's attributes (found by e2e, not by jsdom).
- After experimenting with root files (`app/layout.tsx`…), stale route types under `.next/dev` break `pnpm build`: `rm -rf .next`.
- Never `npm install` here (pnpm only); `git add -A` after someone ran another package manager picks up its lockfile: check `git status` before committing.
