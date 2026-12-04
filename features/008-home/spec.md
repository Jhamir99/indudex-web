# Spec: Home

Status: approved (2026-12-04). Written from the outline, the legacy's first page (`web/app/features/search/{SearchPage,HowItWorks,RollingNumber,Latest,Backdrop,FrontPicks}.tsx`, `today.server.ts`, `shared/roll.ts`, `docs/research/{how-it-works,count-animation,front-backdrop}.md`, at `847ee526`), the search page of `005-filters`, the results of `006-results`, and the owner's answers of 2026-12-04: of the legacy's first page, only How it works comes (not the newest offers' cards, the top employers and groups, or the backdrop); the offer count rolls as the legacy's did, built with what the project already has; the first page also says when the offers were updated; How it works keeps the legacy's own drawings.

## 1. Context and goal

`/[locale]` is the search page (`005`): a title, the bar, the Filters button, a status line, and the results (`006`) once something is searched. With nothing searched (no words, no filter, not the newest offers: `004`'s "nothing asked"), the page has nothing under its bar but a status line asking for a search.

The legacy's first page, with nothing searched, said under its title how many offers it listed (figures that turned while the pile loaded, then landed on the number), showed How it works under the bar (three steps, each with a small drawing in the site's colours: filter on your device, keep your code, apply at the source), and said when the offers were updated. It also drew the day's offers behind the page, showed ten of the newest offers as cards, and the employers and groups with most offers: those stay out (§7).

**Goal:** with nothing searched, the search page says what the site holds (the count), how it works, and how fresh its offers are; a search puts the results in their place.

**Why:** a first visit should understand in a glance what the site does and that it keeps nothing about them (`AGENTS.md`'s rules: the CV and the filters stay on the device, the code instead of an account), and the product rule asks the page to say when the offers were last rebuilt.

## 2. Users

- **Visitor** arriving at `/en`, `/es` or `/cat` with nothing in the address after `#`, on a phone, a tablet or a desktop.
- **Search engines**, which read the page without searching.

## 3. User stories

- As a first-time visitor, I want to see how many offers the site lists, so I know it is worth a search.
- As a first-time visitor, I want to understand in three steps how the site works and that nothing about me is sent.
- As a visitor, I want to know how fresh the offers are before I search.
- As a visitor who searched, I want the page to show my results, not the introduction.

## 4. Functional requirements

**FR-1 — The first page.**
With nothing asked (`004`'s rule: no filter in the profile code, no words, not the newest offers), the search page shall show, under its title, the offer count (FR-2); under the bar, How it works (FR-3); and at its foot the update line (FR-4). Once anything is asked, the count and How it works give way to the status line and the results; asking nothing again (Back, Clear and Search) brings them back.
_Acceptance:_ WHEN `/en` is opened with nothing after `#`, THE SYSTEM SHALL show the count, How it works and the update line. WHEN a search is made, THE SYSTEM SHALL hide the count and How it works and show the status line and the results. WHEN the visitor goes Back to the address with nothing asked, THE SYSTEM SHALL show them again.

**FR-2 — The offer count.**
Under the title, a line shall say how many offers the site lists ("464,837 offers listed": the pile's offers, the number `005`'s status line counts from, written as the page's language writes numbers, grouped). While the pile loads, its figures turn, and they land on the number once it is known, as the legacy's count did; with reduced motion asked for (`prefers-reduced-motion`), nothing turns and the number appears when known. The line keeps its place and size while the figures turn and land, so nothing under it moves. A screen reader hears the number once it is known, not the turning figures.
_Acceptance:_ WHILE the pile loads, THE SYSTEM SHALL turn the figures and say "offers listed". WHEN the pile is loaded, THE SYSTEM SHALL show "464,837 offers listed" (`/es`: "464.837 ofertas publicadas"). WHERE reduced motion is asked for, THE SYSTEM SHALL show the number without turning. WHEN the pile fails to load, THE SYSTEM SHALL show no number (the status line says why, `005`).

**FR-3 — How it works.**
Under the bar, a section "How it works" shall list three steps in order, each with its number, its name, its line and its drawing: "Filter on your device" ("Your CV and filters are never sent anywhere."), "Keep your code" ("All your filters in one code. No account."), "Apply at the source" ("Every offer links to its source."). The drawings are the legacy's own (a list with ticks, the code with its copy button, a card with an arrow out), drawn in the site's colours in light and dark, and passed over by screen readers. The section gives way to the Filters panel while it is open, as the legacy's did.
_Acceptance:_ WHEN nothing is asked, THE SYSTEM SHALL show the three steps as an ordered list with their names and lines. WHEN the Filters panel opens, THE SYSTEM SHALL hide How it works, and show it again when the panel closes with nothing asked.

**FR-4 — When the offers were updated.**
At the foot of the first page there shall be `006`'s update line ("Offers updated 3 hours ago · Every offer links to its source."), and its warning when the sources were last read more than two days before, as under a search's results.
_Acceptance:_ WHEN nothing is asked and the pile is loaded, THE SYSTEM SHALL show the update line at the page's foot, with the warning past two days.

**FR-5 — Words in three languages.**
Every word shall come from `messages/{en,es,ca}.json`, from the legacy's own translations where they exist; numbers and times formatted by the page's language.
_Acceptance:_ The messages' test passes; e2e in `/es` and `/cat` shows How it works and the count in Spanish and Catalan.

## 5. Non-functional requirements

- **In the page's HTML:** the title, the count's words and How it works (its steps and lines) are in the HTML the server sends, so a search engine and a visitor without scripts read them; the number and the update line come with the pile.
- **Responsive:** the steps one under the other on a phone, side by side from tablet width; no horizontal scroll at 360 px; the drawings scale with their step.
- **Accessible:** WCAG 2.2 AA (axe in e2e, light and dark); the steps an ordered list with a heading; the drawings `aria-hidden`; the count announced once, with its number.
- **Motion:** the count's turning is the only motion, short (about a second), and none with reduced motion asked for.
- **No new dependency** for the animation unless the plan finds the project cannot do it with what it has.

## 6. Edge cases

- An address with a profile code that names no filter (an empty plate): nothing asked, the first page shows.
- `#all=1` (the newest offers): asked; the results show, not the first page.
- A visitor who opens the panel, ticks, and closes it: the choice is searched (`005`), so the first page gives way.
- A pile that takes long: the figures keep turning, the update line waits for the pile.
- A pile that fails: no number, no update line; the status line says why and offers Retry (`005`); How it works still shows.
- A page in Catalan for a number past a million: grouped as Catalan writes it ("1.234.567").

## 7. Out of scope

- The newest offers' cards, the top employers and groups, and the backdrop of the day's offers (the owner, 2026-12-04): not on the first page.
- Landing pages per occupation or country for search engines.
- The about pages (`009`) and the company directory (`010`).
- The CV reader's button (`007`, in the panel).

## 8. Completion criteria

- FR-1 to FR-5 pass their acceptance tests; `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` and `pnpm test:e2e` (mobile, tablet, desktop, axe light and dark) are green.

## 9. Open questions

- None. (2026-12-04: How it works only, with the legacy's drawings; a rolling count with what the project has; the update line on the first page too.)
