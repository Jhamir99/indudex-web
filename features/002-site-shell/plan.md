# Plan: Site shell

Implements `spec.md` (FR-1 to FR-9). Status: approved on 2026-11-29 (Base UI, Barlow downloaded). Nothing here is implemented yet.

## 1. Constitution and spec check

- The spec rules: every item below maps to an FR; what the spec does not say is listed in "Decisions" (section 8).
- Tests as a gate: Vitest for the pure pieces and the client components that can render alone, Playwright for the rest (async Server Components cannot render in Vitest), on mobile, tablet and desktop.

## 2. What the legacy does (reference, not code to copy)

- `SiteNav`: skip link, brand (logo + "INDUDEX" in Barlow Condensed caps), page links (`aria-current` on the current one), `LanguageMenu`, `ThemeButton`. One line from 320 px: the logo hides under 360 px, gaps narrow under 375 px.
- `LanguageMenu`: a `<details>` pill with the current flag and code (EN, ES, CAT, chevron from 768 px), a popover listing every language by its own name, alphabetical, the current one marked and not a link; the first page passes its `#…` along. Flags from flag-icons (MIT).
- `ThemeButton`: moon in light, sun in dark, `aria-pressed`; a script in the head sets `.dark` before the first paint. The legacy stored nothing; here the choice is kept on the device (spec FR-4).
- `PageFrame`: 1200 px wide, 20 px margins, 48 px from 768 px; text pages 640 px; `PageTitle` in Archivo at 108 % width.
- `site.css`: the colour tokens for light and `.dark`, Archivo self-hosted (variable, widths 62-125 %), Barlow and Barlow Condensed only where installed (system fonts otherwise), the logo's two tones.
- Not found: a big "404", the title "That page does not exist.", a line on pasting the code in the search bar, and a "Back to search" button.

## 3. Libraries

| Library                                                                                                      | Why                                                                                                                                                                         | FR         |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| **shadcn/ui** (CLI, copies components into the repo)                                                         | Accessible dropdown menu and button, styled with Tailwind; the owner's choice                                                                                               | FR-3, FR-4 |
| `@base-ui/react`, `class-variance-authority`, `cn`, and `shadcn` + `tw-animate-css` (dev: CSS read at build) | What shadcn's components need (installed by its CLI). `cn` is shadcn's own package (`shadcn-ui/cn`), replacing `clsx` + `tailwind-merge`; its components import it directly | FR-3, FR-4 |
| `next-themes` (installed)                                                                                    | Class on `<html>` set before the first paint, system following, choice kept in `localStorage`                                                                               | FR-4       |
| `lucide-react` (installed)                                                                                   | Moon, sun and chevron icons                                                                                                                                                 | FR-3, FR-4 |
| `@axe-core/playwright` (installed)                                                                           | Accessibility check in the e2e tests                                                                                                                                        | NFR        |

`react-aria-components` was installed and removed on 2026-11-29: shadcn covers the same need. `msw` and `openapi-msw` (installed) are for `003` onwards; this feature calls no API.

## 4. Layout (feature-first)

```
components.json                         # shadcn config: style, Tailwind v4, aliases below
public/flags/{gb,es,es-ct}.svg          # flag-icons' drawings + LICENSE.txt (MIT)
messages/{en,es,ca}.json                # SiteShell and NotFound namespaces (FR-9)
src/app/globals.css                     # tokens: the legacy palette mapped onto shadcn's names, light and dark (FR-8)
src/app/[locale]/layout.tsx             # fonts, ThemeProvider, SiteHeader, <main id="main">, page frame (FR-6)
src/app/[locale]/not-found.tsx          # renders the feature's NotFoundPage (FR-7)
src/app/[locale]/[...rest]/page.tsx     # unknown paths under a locale call notFound() (FR-7)
src/app/[locale]/page.tsx               # placeholder home restyled with the tokens (its content is 008's)
src/features/site-shell/                # grouped into subfolders on 2026-11-30 (folder-size rule in AGENTS.md)
  header/
    site-header.tsx                     # skip link, brand, nav links, language menu, theme button (FR-1, FR-2, FR-5)
    skip-link.tsx                       # client: moves the focus to <main> without touching the `#` (the plate) (FR-5)
    main-id.ts                          # the id of <main>, read by the layout (server) and the skip link (client)
    nav-link.tsx                        # client: marks the current page (aria-current) (FR-2)
    nav-items.ts                        # the menu's page links: empty now; 009 and 010 add theirs
  brand/
    brand.tsx, logo.tsx                 # the 135° I, two tones from the tokens, and the name (FR-1, FR-8)
  language-menu/
    language-menu.tsx                   # client: shadcn DropdownMenu, flags, keeps the hash (FR-3)
    languages.ts                        # names, codes, flag files, alphabetical order; pure (FR-3)
  theme/
    theme-provider.tsx                  # client wrapper of next-themes (FR-4)
    theme-button.tsx                    # client: moon/sun, aria-pressed (FR-4)
  not-found-page.tsx                    # the 404 content (FR-7)
src/shared/use-location-hash.ts         # client hook: the current `#…`, kept up to date (FR-3); moved here by 003-plate T001
src/shared/ui/                          # shadcn components: button.tsx, dropdown-menu.tsx (edited freely: they are our code)
src/shared/lib/utils.ts                 # cn()
src/shared/page/page-head.tsx           # TextColumn, PageTitle, PageHead for every feature's pages (FR-6)
e2e/site-shell.spec.ts                  # FR-1 to FR-7 on mobile, tablet, desktop (+ 320 px)
```

`src/app` imports from `src/features/site-shell` (routes may import features); other features import only `src/shared/page` and `src/shared/ui`, never `src/features/site-shell`.

## 5. Key behaviours

- **Theme (FR-4):** `ThemeProvider` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`; `<html suppressHydrationWarning>`. Dark tokens apply to `.dark`, and also to `:root:not(.light)` under `prefers-color-scheme: dark`, so the theme follows the system with scripts disabled. The button reads `resolvedTheme` after mounting (renders both icons, CSS shows one, so nothing jumps before hydration).
- **Language menu (FR-3):** the items are next-intl `Link`s from `@/i18n/navigation` with `href={{ pathname, hash }}` and `locale={lang}`; `pathname` from next-intl's `usePathname`, `hash` from `useLocationHash` (`useSyncExternalStore` on `hashchange`, empty on the server). Without scripts the links work without the hash. The current language is a `DropdownMenuItem` that is disabled-looking but readable, with `aria-current`, not a link. Flags of the open menu are rendered only when it opens (the dropdown's content mounts on open); the pill's flag has `fetchPriority="low"`.
- **Not found (FR-7):** `[...rest]/page.tsx` calls `notFound()`, so the status is 404 and `[locale]/not-found.tsx` renders `NotFoundPage` in the prefix's language. Found on 2026-11-29 (T011) with Next 16.4.5, also in a bare Next app: on `notFound()` the server answers 404 with an empty error shell (`<html id="__next_error__">`) and the browser renders the not-found page from the React payload, so the page needs scripts (the site needs them anyway; 404s are `noindex`). Tried and dropped: a pass-through `app/layout.tsx` + `app/not-found.tsx` (next-intl's setup: the 404 came out in English for every locale) and `global-not-found` (covers only unmatched addresses, not `notFound()` under `[locale]`). A not-found under `[locale]` cannot export metadata, so `NotFoundPage` renders React 19's `<title>`. Addresses with a dot and no locale (`/x.png`, skipped by the proxy) get Next's default 404.
- **Look (FR-8):** shadcn's token names carry the legacy palette: `background` = ground, `foreground` = ink, `primary` = accent, `muted` = surface, `muted-foreground` = n-600, `accent` (hover) = hover, `popover`/`card` = raised, `border`/`input` = line, `ring` = accent. The legacy-only tokens keep their names (`n-100`...`n-800`, `hair`, `press`, `logo-top`, `logo-mid`, `shadow-pop`), except the accent scale, which is `brand-100`...`brand-900` because shadcn's `accent` is the hover tint. The tokens of the offer cards (`card` veil, `card-seen`, `tag-ring`, their shadows) come with `006-results`. The dark tokens are written under `.dark` and under `prefers-color-scheme: dark` for `:root:not(.light, .dark)`; a Vitest test keeps the two copies equal (`light-dark()` was tried and dropped: it takes colours only, and shadcn's components wrap colours in `color-mix()`). Containers `page` 1200 px and `text` 640 px. Archivo, Barlow and Barlow Condensed via `next/font/google`, self-hosted at build (Archivo variable with `axes: ['wdth']`; Barlow and Barlow Condensed in the weights the legacy's CSS uses), each exposed as a CSS variable behind `font-wide`, `font-body` and `font-head`. Geist is removed.

## 6. Test strategy

- Vitest: `languages.ts` (order by own name, codes EN/ES/CAT, flag files), `useLocationHash` (reads and follows `hashchange`), `NavLink` (`aria-current` on the current path), `ThemeButton` (toggles and `aria-pressed`, with `next-themes` in a provider).
- Playwright (`e2e/site-shell.spec.ts`, all three projects): brand link per locale; one line and no horizontal scroll at 320/375/768/1280; logo hidden under 360; skip link on first Tab moves focus to `#main`; language switch keeps `#abc` and the path; theme follows an emulated dark scheme, the button switches it, a reload keeps it with `html.dark` present before hydration; `/es/no-existe` answers 404 in Spanish with a link to `/es`; axe finds no violations on `/en` and the 404 page in light and dark.
- `src/i18n/messages.test.ts` keeps the three locales' keys equal.

## 7. Documentation updates

- `CLAUDE.md`: shadcn (`components.json`, `pnpm dlx shadcn@latest add <component>`, components in `src/shared/ui`), fonts (Archivo; Geist gone), theme (next-themes), tokens.
- `MEMORY.md`: state, the decisions of section 8, the libraries.
- `features/README.md`: 002 done.

## 8. Decisions

- **shadcn/ui on Base UI** (`--base base`) for the menu and the button (owner, 2026-11-29); its components live in `src/shared/ui`, its helper in `src/shared/lib/utils.ts` (aliases in `components.json`, so the feature-first layout holds).
- **Theme kept on the device** with next-themes' default key (`theme` in `localStorage`) (owner, 2026-11-29).
- **Nav links** added by the features that own the pages; 002 ships with none (owner, 2026-11-29).
- **Flags** as the legacy: flag-icons' `gb`, `es`, `es-ct`, copied with their MIT licence (owner, 2026-11-29).
- **Barlow downloaded** (owner, 2026-11-29), unlike the legacy: Barlow and Barlow Condensed are served by the site with `next/font`, like Archivo, so every visitor sees the same fonts.
