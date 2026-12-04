# Plan: Home

Implements `spec.md` (FR-1 to FR-5). Status: approved (2026-12-04). A port of the legacy's How it works (`web/app/features/search/HowItWorks.tsx`, its art classes in `web/app/styles/site.css`) and its rolling count (`app/lib/roll.ts`, `RollingNumber.tsx`, `docs/research/count-animation.md`, at `847ee526`) onto `005-filters`' search page, with `006-results`' update line.

## 1. Constitution and spec check

- Only the spec's pieces: the count, How it works, the update line. No newest offers, no top employers or groups, no backdrop.
- Logic (when the first page shows, the count's text, the roll's steps) tested with Vitest; the page with Playwright on three sizes, axe in light and dark.

## 2. Where it goes

- A new feature, `src/features/home/`. Its `index.ts` exports `OfferCount` and `HowItWorks`.
- `005`'s `search-page.tsx` decides when the first page shows (`firstPage`, §4) and draws `OfferCount` under the title, `HowItWorks` under the bar (not while the panel is open), and `006`'s `UpdateLine` at the foot; with nothing asked the status line already says nothing (`005`).
- `006`'s `results/index.ts` also exports `UpdateLine` (the same line under the results and on the first page, spec FR-4). Nothing else of 006 changes.

## 3. Layout

```
src/features/home/
  index.ts
  offer-count.tsx        # "464,837 offers listed": the number in a RollingNumber, the words beside it
  rolling-number.tsx     # the legacy's RollingNumber: React leaves the span's figures to roll.ts
  roll.ts                # the legacy's app/lib/roll.ts ported (spin, land), typed; reduced motion read at each call
  how-it-works.tsx       # the three steps, an <ol> with a heading; the drawings inline SVG, aria-hidden
  how-art.tsx            # the legacy's three SVG drawings, their classes mapped to the site's tokens
e2e/home.spec.ts
```

Folders stay under 12 files with their tests.

## 4. When the first page shows (FR-1)

- `firstPage = state.status === "nothing-asked" || (address asks nothing && pile not loaded)`: before the pile is in, the address alone says it (no `p`, `q`, `all`, `a`), so the server's HTML (which never sees the hash, `useLocationHash`'s server snapshot is `""`) and the first client render draw the first page; once the pile is in, `004`'s state decides (an empty plate is nothing asked; a plate with filters is a search). A link with a search in its hash draws the first page in the server's HTML and drops it at hydration: the hash never reaches the server, so this is the most the HTML can know.
- `HowItWorks` shows when `firstPage && !open`; `OfferCount` when `firstPage`; `UpdateLine` when `firstPage && pile`.

## 5. The count (FR-2)

- **`roll.ts`:** the legacy's module as it is (each figure a column of thirty digits turning by a CSS keyframe at its own pace and phase; landing left to right by a transition, 800 ms plus 120 ms a figure, an ease-out without overshoot; the marks between figures still; `aria-busy` while turning), typed, with `matchMedia("(prefers-reduced-motion: reduce)")` read at each call rather than once at import (the module is imported on the server too).
- **CSS:** the legacy's `roll__col`, `roll__mark`, `roll__strip`, `roll__digit` and `@keyframes roll-turn` in `src/app/globals.css` under `@layer components` (Tailwind v4), the windows 1.2 em with their edges faded by a mask, tabular figures. No new dependency: the project has CSS keyframes and transitions (`tw-animate-css` is for shadcn's own enter and exit animations, not a counter).
- **`RollingNumber`:** a `<span>` whose content React never renders after the first (`dangerouslySetInnerHTML` with "…"), driven in an effect: `text === null` spins with the guess "000,000" (the shape of today's count), else lands. The words ("offers listed", ICU plural) are a sibling React renders, so the server's HTML says "… offers listed".
- **Number:** `pile.index.counts.offers`, formatted with `useGrouping: "always"` as `006` and `005`'s status line do; the pile's failure (`error`, `not-published`) lands on "" and the words go with it.

## 6. How it works (FR-3)

- The legacy's markup as a React component: `<section aria-labelledby>` with an `<h2>`, an `<ol>` of three `<li>`, each the drawing (`aria-hidden`) and the number, name and line. The three SVGs copied from `HowItWorks.tsx`; their classes (`art-card`, `art-on`, `art-off`, `art-tick`, `art-bar`, `art-faint`, `art-strong`, `art-pill`, `art-code`, `art-button`, `art-copy`, `art-dot`, `art-arrow`) become Tailwind `fill-*`/`stroke-*` classes on the site's tokens (`card`, `primary`, `border`, `muted-foreground`, …), so light and dark follow the theme. The copy button's icon is lucide's `Copy` drawn inside the SVG (`<Copy>` renders an `<svg>`, nested with `x`, `y`, `width`, `height`).
- One step under the other on a phone, three side by side from `md`, as the legacy's CSS laid them out.

## 7. Words

- `Home` namespace in `messages/{en,es,ca}.json`: `offersListed` (ICU plural, "offers listed"), `howTitle`, the three steps' names and lines; the legacy's Spanish and Catalan for all of them (`app/lib/{es,ca}.ts` have every line). "Every offer links to its source." is 006's own.

## 8. Test strategy

- **Unit:** `roll.test.ts` (jsdom, fake timers): `spin` builds one column per figure and keeps the marks, nothing under reduced motion, `land` ends on the plain text and drops `aria-busy`, a later `land` wins over an earlier; `offer-count.test.tsx` in Spanish ("464.837 ofertas publicadas", "…" while loading, nothing after a failure); `how-it-works.test.tsx` (an ordered list of three with their names, the drawings hidden from the accessibility tree); 005's `search-page.test.tsx`: the first page with nothing asked, gone after a search, back after Back, How it works hidden while the panel is open, the update line at the foot.
- **e2e (`e2e/home.spec.ts`):** per size: `/en` shows the count landing on "464,837 offers listed", How it works and the update line; the server's HTML (a request without scripts) holds How it works and "offers listed"; a search hides them, Back brings them back; reduced motion shows the number without turning columns; `/es` and `/cat`; steps side by side from tablet width, no horizontal scroll at 360 px; axe light and dark.

## 9. Documentation updates

- `CLAUDE.md` (the feature, `roll.ts`'s CSS in `globals.css`), `MEMORY.md`, `features/README.md` (done).

## 10. Decisions

- 2026-12-04 (owner): How it works only, with the legacy's drawings; the count rolling as the legacy's, with what the project has; the update line on the first page.
- Plan: `roll.ts` ported, not rebuilt with a library. Why: it is 86 lines of CSS transforms the owner already approved on indudex.com, and needs no dependency.
- Plan: `UpdateLine` exported by `006`, not copied. Why: one line, one rule for the warning past two days.
- Plan: the first page drawn from the address alone until the pile is in. Why: the server's HTML carries How it works for search engines and visitors without scripts (spec §5).
