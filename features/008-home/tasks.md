# Tasks: Home

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency and have a verifiable "Done when". Every task ends with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` green, run with `&&` and no pipe; tasks with a screen also `pnpm test:e2e`.

**Depends:** `005-filters`, `006-results`, `007-cv-reader` (done).

- [x] **T001 — The rolling count** · FR: FR-2 · Depends: —
      Done when: `home/roll.ts` (the legacy's, typed, reduced motion read at each call) and its CSS in `globals.css`; `rolling-number.tsx` and `offer-count.tsx`; the `Home` messages (en, es, ca, the legacy's translations); tests: `spin` builds a column per figure and keeps the marks, does nothing under reduced motion, `land` ends on the plain text without `aria-busy`, a later `land` wins; the count in Spanish ("464.837 ofertas publicadas"), "…" while loading, nothing after a failure.
      2026-12-04: done. `home/roll.ts`: the legacy's `app/lib/roll.ts` typed (`spin`, `land`), reduced motion read at each call; its CSS (`roll__col`, `roll__mark`, `roll__strip`, `roll__digit`, `@keyframes roll-turn`, still under reduced motion) appended to `globals.css` under `@layer components`. No dependency added. `rolling-number.tsx` (React leaves the span's figures to `roll.ts`; the page arrives with "…"), `offer-count.tsx` (`OfferCount`: grouped always; the guess "000,000"; a real space between the number and "offers listed", found by its test: the gap alone made screen readers read "464.837ofertas"). `Home` messages (8 keys): the legacy's Spanish and Catalan for every line. Tests: a column per figure and the comma still, busy while turning; nothing under reduced motion; landing ends on the plain text, not busy; a later number wins; a plain show when nothing turned; the count in Spanish turning, landing on "464.837 ofertas publicadas", empty after a failure.
- [ ] **T002 — How it works** · FR: FR-3 · Depends: —
      Done when: `how-it-works.tsx` and `how-art.tsx` (the legacy's three drawings on the site's tokens); tests: an ordered list of three steps with their names and lines under a heading, the drawings hidden from the accessibility tree, in Spanish and Catalan.
- [ ] **T003 — On the search page** · FR: FR-1, FR-4 · Depends: T001, T002
      Done when: `home/index.ts` exports `OfferCount` and `HowItWorks`; `results/index.ts` also exports `UpdateLine`; 005's `search-page.tsx` draws the first page by plan §4; its tests: the first page with nothing asked (before and after the pile), gone after a search, back after Back, How it works hidden while the panel is open, the update line at the foot; 005's and 006's tests still pass.
- [ ] **T004 — End to end** · FR: FR-1 to FR-5 · Depends: T003
      Done when: `e2e/home.spec.ts` passes on mobile, tablet and desktop: the count landing on its number, How it works and the update line; the server's HTML holds How it works and "offers listed"; a search hides them and Back brings them back; reduced motion without turning; `/es` and `/cat`; steps side by side from tablet width, no horizontal scroll at 360 px; axe light and dark.
- [ ] **T005 — Close** · FR: all · Depends: T004
      Done when: `CLAUDE.md`, `MEMORY.md` and `features/README.md` (done) are updated; every check, e2e included, green.
