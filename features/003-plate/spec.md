# Spec: Plate

Status: done (2026-12-02). Written on 2026-11-29 from the legacy's codec (version 6, `app/lib/codec.ts` at 9fba678), its tests and its hash handling, and the owner's decision to port the matching engine into this repo.

## 1. Context and goal

The visitor's whole filter profile is packed into a short code, the "plate", that lives after the `#` of the address, so it can be copied, pasted and bookmarked. Browsers never send the part after `#` to a server, which is how the product keeps the profile off its servers (a non-negotiable rule, `AGENTS.md`). The legacy site has been handing out plates since September 2026, in six versions of the format; people have them in bookmarks and messages.

**Goal:** turn a profile into a plate and a plate back into the profile exactly as the legacy does, so every plate the legacy made keeps meaning the same here, and read and write the plate in the address.

**Why:** the search, the filters and the CV reader (`004` to `007`) all start from the profile, and the profile travels only as a plate.

## 2. Users

- **Visitor**: comes with a plate (a bookmark, a link, a pasted code) or builds a profile and keeps its plate.
- **The other features** of the web (indirect): read the profile from the plate and write it back as the filters change.

## 3. User stories

- As a visitor, I want a link with my plate to open with my filters set, in any language of the site.
- As a visitor with a plate made by the old site, I want it to bring back the same filters.
- As a visitor, I want a mistyped or cut plate to be refused rather than read as other filters.
- As a visitor, I want my filters kept in the address as I change them, so the address is always my search.

## 4. Functional requirements

**FR-1 — Profile.**
A profile shall hold what the legacy's version 6 holds: families, specialties, countries in order of preference, a town with a distance, languages, degrees held, level, years cap, highest degree, offers with no fixed country, posted window, work modes, minimum pay, only offers that state pay, hide temporary contracts, role words, deal-breaker chips and deal-breaker words.
_Acceptance:_ Any input is put right into a tidy profile with the legacy's rules (sets sorted and without repeats, countries keeping their order, a specialty bringing its family, a town bringing its country, out-of-range values set to their default, at most 8 words of at most 24 bytes, cut between characters).

**FR-2 — Same plate as the legacy.**
When the system turns a profile into a plate, it shall write the legacy's version 6 format byte for byte.
_Acceptance:_ For a set of profiles turned into plates by the legacy's own code, this system writes the same plates.

**FR-3 — Old plates keep their meaning.**
When the system reads a plate of version 2 to 6, it shall give the profile the legacy gives for it.
_Acceptance:_ Every plate in the legacy's tests, and every plate of the set above, reads as the legacy reads it. A version-1 plate is refused with the reason that it is from an earlier version and a new one must be made; a plate of a version newer than 6 is refused as from a newer version.

**FR-4 — A wrong plate is refused.**
If a plate has a character changed, missing or added, or is not a plate at all, then the system shall refuse it and give no profile.
_Acceptance:_ A changed character, a missing character, junk and an empty string are refused; a plate longer than 4,000 characters is refused at once, without being read. Letters added at the end are refused too, which the legacy did not always do (see the plan's decisions): the only plates refused here that the legacy read are ones with zero bytes added after their checksum.

**FR-5 — Catalogue order.**
The plate shall name catalogue entries (families, countries, languages, degrees, deal-breakers, occupations) by their position in the catalogues the processor publishes, which only ever grow at the end.
_Acceptance:_ An entry the catalogue does not have is left out of a plate; a position the reader's catalogue does not have yet is ignored.

**FR-6 — Plate in the address.**
The system shall read the plate from the `p` part of the address after `#` and write it there as the profile changes, leaving the other parts after `#` as they are and adding no entry to the browser's history.
_Acceptance:_ `#p=<plate>` gives the plate; writing a new plate keeps any other part (e.g. `q=…`); an empty profile removes `p`; Back does not step through each change; whoever follows the address after `#` (the language menu, `002`) sees the new plate at once.

**FR-7 — A pasted plate.**
When a visitor pastes text, the system shall tell whether it is a plate, also when it comes with `#p=` or `p=` in front.
_Acceptance:_ A plate alone, `p=<plate>`, `#p=<plate>`, the part after `#` with other parts and a whole address copied from the bar are recognised; ordinary words are not, including words of base64url letters such as "engineering", which the legacy's test took for plates.

## 5. Non-functional requirements

- **Privacy:** the plate is read and written only in the browser; nothing about it is sent anywhere.
- **Size:** an empty profile's plate is at most 39 characters; a typical one stays under 150; the fullest possible profile stays under 4,000.
- **Speed:** reading or refusing any plate takes well under a frame (a plate of 5 MB is refused in under 100 ms).
- **Same in every locale:** the plate carries no language; the same plate gives the same profile under `/en`, `/es` and `/cat`.

## 6. Edge cases

- A plate whose town's country is not in the catalogue: the town is dropped.
- A word cut to fit is cut between two characters, never inside one.
- A town without a name, or off the globe, is no town.
- A plate with bits set beyond the reader's catalogue (made by a newer catalogue): those entries are ignored, the rest read.
- The address has `#p=` with nothing after it: no plate.

## 7. Out of scope

- Fetching the catalogues from the API (`004-offer-pile`); this feature takes the catalogues' ids as given.
- Showing a refused plate's reason to the visitor, and the code row (`005-filters`).
- The other parts the legacy kept after `#` (`q`, `r`, `a`, `all`, `co`, `dbg`): added by the features that use them.
- Any change to the format (a version 7).

## 8. Completion criteria

- FR-1 to FR-7 are covered by unit tests, including the legacy's plates of versions 2 to 6 and a set of plates made by the legacy's own encoder.
- The format is documented in this repo, at version 6, with its history.
- `features/README.md` marks this feature done.

## 9. Open questions

- None.

## Legacy reference

`app/lib/codec.ts` (version 6), `test/codec.test.mjs`, `test/fixtures/catalogue-order.json`, `docs/CODEC.md` (says version 5; the code is at 6), `web/app/features/search/hash.ts`. The catalogue order is recorded in indudex-scrapper's `catalogues/positions.json` and matched the legacy's on 2026-11-29.
