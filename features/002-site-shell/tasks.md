# Tasks: Site shell

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency, name the functional requirements (FR) they cover and have a verifiable "Done when". Tick the box only when the "Done when" is true. Each takes 20-45 minutes; split one if it does not fit in one sitting.

**Check for every task:** `npm run lint && npm run format:check && npm run typecheck && npm run test:run` is green; UI tasks also run `npm run test:e2e`.

**Depends:** `001-localization` (done). Plan approved on 2026-11-29.

## Tasks

- [x] **T001 — shadcn set up in the feature-first layout** · FR: FR-3, FR-4 (enabler)
      Done when: `npx shadcn@latest init` has written `components.json` with the aliases `ui` → `@/shared/ui` and `utils` → `@/shared/lib/utils`; `button` and `dropdown-menu` are added under `src/shared/ui/`; the dependencies it installs are in `package.json`; `npm run build` passes; nothing of shadcn's starter tokens is left that the next task does not map.
- [x] **T002 — Tokens: the legacy palette on shadcn's names, light and dark** · FR: FR-8, FR-4 · Depends: T001
      Done when: `src/app/globals.css` holds the legacy's light tokens in `:root` and dark ones in `.dark` and in `:root:not(.light)` under `prefers-color-scheme: dark`, mapped as in plan section 5, plus the legacy-only tokens, the `page` (1200 px) and `text` (640 px) containers and a header comment crediting the legacy's `site.css`; the old starter variables are gone; the placeholder home uses the tokens instead of `zinc` classes.
- [x] **T003 — Fonts: Archivo, Barlow and Barlow Condensed self-hosted, Geist removed** · FR: FR-8 · Depends: T002
      Done when: Archivo (variable, `wdth` axis), Barlow and Barlow Condensed load through `next/font/google` and are exposed as CSS variables used by `font-wide`, `font-body` and `font-head`; Geist is gone from the layout and `CLAUDE.md`; the network panel of `npm run start` shows no request to a third-party host.
- [x] **T004 — Messages for the frame and the not-found page** · FR: FR-9 · Depends: —
      Done when: `messages/{en,es,ca}.json` have the `SiteShell` (skip to content, site menu label, language label, dark mode, light or dark) and `NotFound` (page title, heading, back line with the link, back button) keys, the English from the legacy and the Spanish and Catalan from the legacy's `es`/`ca` tables; `src/i18n/messages.test.ts` passes.
- [ ] **T005 — Theme provider and theme button** · FR: FR-4 · Depends: T001, T002, T004
      Done when: `theme-provider.tsx` and `theme-button.tsx` exist as in plan section 5; the layout wraps the app in the provider with `suppressHydrationWarning` on `<html>`; a Vitest test renders the button in the provider and checks it switches the theme and its `aria-pressed`.
- [ ] **T006 — Logo and brand** · FR: FR-1, FR-8 · Depends: T002, T003
      Done when: `logo.tsx` draws the legacy's 135° I in the two logo tones, hidden under 360 px; the brand links to `/` of the current locale through `@/i18n/navigation`.
- [ ] **T007 — Languages data and the location-hash hook** · FR: FR-3 · Depends: —
      Done when: `languages.ts` (own names, codes EN/ES/CAT, flag files, alphabetical by own name) and `use-location-hash.ts` exist, with Vitest tests for the order and codes, and for the hook reading the hash and following `hashchange` (empty on the server).
- [ ] **T008 — Flags** · FR: FR-3 · Depends: —
      Done when: `public/flags/{gb,es,es-ct}.svg` are flag-icons' drawings at a stated version, with its `LICENSE.txt` (MIT) next to them.
- [ ] **T009 — Language menu** · FR: FR-3 · Depends: T001, T004, T007, T008
      Done when: `language-menu.tsx` behaves as in plan section 5 (pill with flag and code, chevron from 768 px, list by own name with flags, current one marked and not a link, links to the same path in the other locale with the current `#…`), and closes on Escape and on a press outside it.
- [ ] **T010 — Header, nav links and page frame** · FR: FR-1, FR-2, FR-5, FR-6 · Depends: T005, T006, T009
      Done when: `site-header.tsx` (skip link first, brand, `nav-items.ts` links through `nav-link.tsx`, language menu, theme button) is in the layout above `<main id="main">`, inside the 1200 px frame with 20/48 px margins; `src/shared/page/page-head.tsx` offers `TextColumn`, `PageTitle` and `PageHead`; a Vitest test checks `NavLink` sets `aria-current` on the current path; the menu is one line at 320 px.
- [ ] **T011 — Not-found page** · FR: FR-7 · Depends: T004, T010
      Done when: after reading the installed Next and next-intl docs on not-found, `[...rest]/page.tsx` and `[locale]/not-found.tsx` render `not-found-page.tsx` in the prefix's language inside the frame, with the link back to that language's first page; `/es/no-existe` answers 404; any extra not-found file the docs require is added.
- [ ] **T012 — End-to-end tests of the shell** · FR: FR-1 to FR-7 · Depends: T010, T011
      Done when: `e2e/site-shell.spec.ts` covers what plan section 6 lists and passes on mobile, tablet and desktop, with a 320 px case; the axe check finds no violations on `/en` and on the 404 page in light and dark.
- [ ] **T013 — Close 002-site-shell** · FR: FR-1 to FR-9 · Depends: T012
      Done when: the check for every task is green including `npm run test:e2e`; the spec's completion criteria hold; `CLAUDE.md`, `MEMORY.md` and `features/README.md` are updated as in plan section 7.
