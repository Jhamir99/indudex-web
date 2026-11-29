# Spec: Site shell

Status: done (2026-11-29). Written on 2026-11-29 from the legacy web and four answers from the owner (theme remembered on the device, nav links added by the features that own the pages, the legacy's look, flags in the language menu).

## 1. Context and goal

Every page of Indudex shares one frame: the brand, the menu, the language choice and the light/dark theme. The legacy site had a recognisable look (its colours, fonts and logo) and a menu that fits one line on the smallest phones. The new web has only a placeholder page with the starter look.

**Goal:** the frame every page sits in, in the legacy's look, responsive from 320 px, plus the page shown for an address that does not exist.

**Why:** every other feature's screens are built inside this frame, so it comes before them; and a visitor coming from the legacy site should recognise it.

## 2. Users

- **Visitor**: any person using the site, on a phone, tablet or desktop, with a mouse, touch, keyboard or screen reader.

## 3. User stories

- As a visitor, I want to recognise the site and get back to its first page from anywhere.
- As a visitor, I want to switch the language of the page I am on without losing my search.
- As a visitor, I want a dark theme, and I want the site to remember my choice on my device.
- As a keyboard or screen-reader user, I want to skip the menu and reach the page's content at once.
- As a visitor who follows a broken link, I want to be told the page does not exist and be sent back to the search.

## 4. Functional requirements

**FR-1 — Brand.**
The frame shall show the Indudex logo and name at the start of the menu, linking to the first page of the current language.
_Acceptance:_ From any page, activating the brand opens `/<prefix>` of the current language. Below 360 px wide the logo is hidden and the name stays.

**FR-2 — Menu on one line.**
The menu shall fit one line from 320 px wide up, on every page, at the same position from page to page.
_Acceptance:_ At 320, 375, 768 and 1280 px wide the menu is one line and the page has no horizontal scroll. The menu holds the brand, the language menu and the theme button; links to other pages are added by the features that build those pages, and the page being shown has its link marked as current.

**FR-3 — Language menu.**
The frame shall offer every supported language (English, Español, Català), each by its own name with its flag, the current one marked and not a link; the closed menu shows the current language's flag and code (EN, ES, CAT).
When the visitor chooses another language, the system shall open the same page in that language and keep the part of the address after `#`.
_Acceptance:_ On `/en/...#abc`, choosing Català opens `/cat/...#abc`. The menu opens and closes with mouse, touch and keyboard, and closes on Escape or a press outside it. Languages are listed by their own names in alphabetical order.

**FR-4 — Theme.**
The site shall follow the device's light or dark setting until the visitor chooses one with the theme button; then it shall keep that choice on this device for later visits.
_Acceptance:_ With no choice made, the theme follows the system and changes with it. After choosing dark, a reload and a new visit open in dark, with no flash of the light theme. The choice never leaves the device. The button says to screen readers whether the dark theme is on.

**FR-5 — Skip to content.**
The frame shall offer a "Skip to content" link as the first thing a keyboard reaches, visible only when focused, that moves focus to the page's main content.
_Acceptance:_ Pressing Tab once on a fresh page shows the link; activating it moves focus to the main content.

**FR-6 — Page frame.**
The frame shall give every page the same width and margins: the menu and wide pages up to 1200 px, with 20 px margins on phones and 48 px from 768 px; text pages in a centred column of at most 640 px.
_Acceptance:_ The brand and the menu do not move when going from one page to another.

**FR-7 — Not-found page.**
When an address does not exist, the system shall show a page in the language of its prefix, inside the frame, saying the page does not exist, with a link back to the first page and a reminder that a search can be restored by pasting its code.
_Acceptance:_ `/es/no-existe` answers 404 with the Spanish page; an address without a known prefix is first sent to English (as today) and then shows the English page.

**FR-8 — Look.**
The frame shall use the legacy site's look: its colour palette in light and dark, its fonts and its logo.
_Acceptance:_ Side by side with the legacy site, the menu, colours and fonts match in both themes.

**FR-9 — Every text translated.**
Every text of the frame shall come from the site's messages in all three languages.
_Acceptance:_ No user-facing text is hardcoded; the messages test passes.

## 5. Non-functional requirements

- **Privacy:** no request to a third party: fonts and flags are served by the site itself. The theme choice is kept only on the device.
- **Accessibility:** WCAG 2.2 AA; no automatic accessibility check fails on the frame or the not-found page; touch targets at least 32 px; visible focus.
- **Performance:** no flash of the wrong theme or of fallback fonts that moves the menu; flags of the closed menu load only when it opens.
- **Responsive:** checked on mobile, tablet and desktop.

## 6. Edge cases

- Scripts disabled: the frame still shows; the theme follows the system; the language links still work as plain links (without the `#` part).
- The device's setting changes while the page is open and no choice was made: the theme follows it.
- Storage unavailable (private window, blocked): the theme button works for the current page view and nothing breaks.
- A visitor on the not-found page switches language: the not-found page in that language.

## 7. Out of scope

- The links to the company directory and the about pages (added by `009-about` and `010-company-directory`).
- The first page's own content (`008-home`) and the search (`003`-`006`).
- Footer: none in the legacy; not added.
- Sending a visitor whose browser prefers another language from English to it: the root already redirects by the browser's language (`001-localization`).

## 8. Completion criteria

- FR-1 to FR-9 are covered by tests (unit or end-to-end) on mobile, tablet and desktop.
- The accessibility check passes on the first page and the not-found page in both themes.
- `features/README.md` marks this feature done.

## 9. Open questions

- None.

## Legacy reference

`web/app/components/{SiteNav,LanguageMenu,ThemeButton,Logo,Page,Icon}.tsx`, `web/app/root.tsx`, `web/app/site/first-scripts.ts`, `web/app/styles/site.css`, `web/app/features/not-found/route.tsx`, `public/flags/`, `docs/research/{logo,front-controls,language-choice}.md`.
