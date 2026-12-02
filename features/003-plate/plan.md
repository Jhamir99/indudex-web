# Plan: Plate

Implements `spec.md` (FR-1 to FR-7). Status: done (2026-12-02); approved on 2026-11-29, with the decisions of section 8. Nothing here is implemented yet.

> Paths: the plate's code moved from `src/features/plate/` to `src/shared/plate/` on 2026-12-02 (`004-offer-pile` T001), since the search, the filters and the CV reader all use it. The paths below are as built.

## 1. Constitution and spec check

- The spec rules: every item below maps to an FR; what the spec does not say is in "Decisions" (section 8).
- Tests as a gate: everything here is pure TypeScript or a small hook, so all of it is covered by Vitest; the plate in a real address is also checked end to end.

## 2. What the legacy does (reference)

`app/lib/codec.ts` is one pure module of 429 lines: a strict base64url, a CRC-16/CCITT-FALSE, a byte `Writer`/`Reader` (bytes, varints, bitfields over a catalogue, length-prefixed UTF-8 cut between characters, signed 16-bit numbers), `normaliseProfile`, `encodeProfile` and `decodeProfile` with the version history (2 to 6; 1 refused), `isEmptyProfile`, `catalogueIds`, and the 4,000-character cap. `web/app/features/search/hash.ts` reads and writes the parts after `#` (`p` the plate, and `q`, `r`, `a`, `all`, `co`, `dbg` for the search) and recognises a pasted plate. The format has no dependency: it is ported as it is, in this repo's style, keeping every byte.

## 3. Layout (feature-first)

```
src/features/plate/
  profile.ts               # Profile, PROFILE_VERSION and the value lists (levels, years steps, posted steps, modes, distances, word limits), normaliseProfile, isEmptyProfile, familyOfSpecialty (FR-1)
  format/                  # the plate's bytes, ported byte for byte (FR-2, FR-4); split from one bytes.ts on 2026-11-30
    base64url.ts           # strict base64url (spare bits zero; characters outside the alphabet skipped)
    crc16.ts               # CRC-16/CCITT-FALSE
    bitfield.ts            # where a catalogue position lives in a bitfield, shared by the writer and the reader
    byte-writer.ts         # ByteWriter: bytes, varints, bitfields, words cut between characters, int16
    byte-reader.ts         # ByteReader: the same, read back
  plate-error.ts           # PlateError and its reasons (wrong, too-short, earlier-version, newer-version), thrown by format/ and codec.ts
  test-support.ts          # refusal(): the reason a call is refused with, for the tests
  codec.ts                 # encodePlate, decodePlate, MAX_PLATE_CHARS (FR-2 to FR-5)
  catalogue-ids.ts         # CatalogueIds: the ids of each positional catalogue in order (FR-5)
  address/                 # the plate in the page's address (grouped on 2026-11-30, folder-size rule)
    plate-in-address.ts    # plateFromHash, hashWithPlate (pure), writePlate (replaceState + hashchange) (FR-6)
    use-plate.ts           # client hook: the plate in the address, kept up to date (FR-6)
    pasted-plate.ts        # isPlate, plateFromPasted (FR-7)
  *.test.ts                # next to each module
  test-fixtures/
    catalogue-ids.json     # the catalogues' ids in order, copied from indudex-scrapper's catalogues/positions.json (FR-5)
    legacy-plates.json     # profiles and the plates the legacy's encoder made for them (FR-2, FR-3)
src/shared/
  use-location-hash.ts     # moved from src/features/site-shell (a second feature uses it now)
scripts/
  legacy-plates.mts        # regenerates legacy-plates.json from a checkout of the legacy (run by hand)
docs/plate-format.md       # the format at version 6 and its history (the legacy's CODEC.md, brought up to date)
```

Nothing here imports from another feature. `src/features/site-shell/language-menu/language-menu.tsx` imports `useLocationHash` from its new place.

## 4. Contracts

- `normaliseProfile(input: ProfileInput): Profile` and `isEmptyProfile(input): boolean`, with the legacy's rules (FR-1).
- `encodePlate(profile: ProfileInput, ids: CatalogueIds): string` (FR-2).
- `decodePlate(plate: string, ids: CatalogueIds): Profile`, throwing `PlateError` whose `reason` is `"wrong"` (does not check out: a character changed, missing or added, junk, too long), `"too-short"`, `"earlier-version"` (version 1) or `"newer-version"`. The reason is a code, not a sentence: `005-filters` turns it into a message in the visitor's language (FR-3, FR-4).
- `CatalogueIds = { families, countries, languages, degrees, vetoes, occupations }`, each the ids in catalogue order. `004-offer-pile` will build it from the catalogues the API serves; here it comes from the fixture (FR-5).
- `plateFromHash(hash): string` (empty when there is none), `hashWithPlate(hash, plate): string` (other parts kept; `p` removed when the plate is empty), `writePlate(plate)` (FR-6).
- `usePlate(): string` (FR-6).
- `isPlate(text)`, `plateFromPasted(text)` (FR-7): a text is a plate when its base64url and checksum check out (`checkedBody` in `codec.ts`, shared with `decodePlate`; no catalogue needed), not by its shape as the legacy's test (8 or more base64url letters, which took "engineering" for a plate).

Names: `plate` here, where the legacy said `code` or `profile code`. The byte format, the version numbers and every rule are the legacy's.

## 5. Key behaviours

- **Byte for byte (FR-2, FR-3):** the encoder writes version 6 only; the decoder reads 2 to 6 with the legacy's branches (2: two bits of posted window and no specialties or town; 3: no work modes or pay; 4: 8 bytes of families; 5: 2 bytes of languages). Optional trailing flags (hide temporary contracts) are written only when set.
- **Legacy plates as fixtures (FR-2, FR-3):** `scripts/legacy-plates.mts` imports the legacy's `app/lib/codec.ts` (Node runs TypeScript by stripping its types) and the legacy's catalogues, builds a set of profiles that together touch every field and boundary (empty; each field alone; every catalogue at its first and last position; long and accented words; a town west of Greenwich and south of the equator; the fullest profile), and writes each with the plate the legacy made. The legacy's hand-written plates of versions 2 to 5 (from `test/codec.test.mjs`) go in the same file with the profile the legacy reads for them. Tests decode every plate to its profile and encode every profile to its plate.
- **Catalogue ids (FR-5):** `test-fixtures/catalogue-ids.json` copies indudex-scrapper's `catalogues/positions.json` (recorded from the legacy at b0cd182, equal to the legacy's catalogues on 2026-11-29), with a header naming its source. A test checks its order against the legacy's `catalogue-order.json` prefix, so a reordered fixture fails.
- **Writing the address (FR-6):** `writePlate` calls `history.replaceState` (no new history entry) with `hashWithPlate(location.hash, plate)`, then dispatches `hashchange`, because `replaceState` fires none and `useLocationHash` (the language menu, `usePlate`) listens to it (noted in `002`).
- **Speed (NFR):** the 4,000-character cap is checked before anything is decoded.

## 6. Test strategy

- `bytes.test.ts`: base64url round trip; strict last character (a changed last character is refused); CRC-16 of a known vector (`"123456789"` → `0x29B1`); varints at 0, 127, 128 and 2^28-1; a cut word keeps whole characters.
- `profile.test.ts`: the normalising rules of FR-1 and the edge cases of the spec (town without a name, off the globe; more than 8 words; out-of-range values).
- `encode.test.ts` and `decode.test.ts` (both over `codec.ts`): every fixture plate decodes to its profile and every fixture profile encodes to its plate; version 1 and a newer version refused with their reasons; a missing, changed and added character refused; junk and empty refused; 5 MB refused in under 100 ms; unknown ids left out; positions past the catalogue ignored; the sizes of the NFR.
- `plate-in-address.test.ts`, `use-plate.test.tsx`, `pasted-plate.test.ts`: FR-6 and FR-7, including `hashchange` after `writePlate`.
- `catalogue-ids` order test (FR-5).
- e2e (`e2e/plate.spec.ts`): a page opened with `#p=<plate>&q=x`, switched to another language with the language menu, keeps both (the plate is not decoded on a page yet: that is `004`/`005`).

## 7. Documentation updates

- `docs/plate-format.md`: new (the format, version 6).
- `CLAUDE.md`: the plate module, the fixtures and how to regenerate them.
- `MEMORY.md`: state; the decisions of section 8.
- `features/README.md`: 003 done.

## 8. Decisions (confirmed 2026-11-29)

- **Only `p` in this feature.** The legacy's other parts after `#` (`q`, `r`, `a`, `all`, `co`, `dbg`) belong to the search and come with `004`-`006`; `hashWithPlate` keeps them untouched.
- **Refusals as reasons, not sentences.** `decodePlate` throws a reason code; the visible message comes with the code row in `005-filters`, in the three languages.
- **Golden plates from the legacy's own encoder**, generated once with a script kept in `scripts/` (it needs a local checkout of the legacy, given as an argument; the result is committed).
- **`useLocationHash` moves to `src/shared/`**, as `AGENTS.md` asks when a second feature needs a piece.
- **No library and no built-in for the bytes (2026-11-30):** `Uint8Array.toBase64`/`fromBase64` reached every engine only in September 2025 (Chrome 140; Safari 18.2, Firefox 133 earlier, MDN's compatibility data), so a phone that cannot update would read no plate; revisit when Baseline widely available (about March 2028). `@scure/base` would still need our cleaning and refusals to match the legacy, and `crc` would be a dependency for eight lines that must stay byte for byte; UTF-8 is already the built-in `TextEncoder`/`TextDecoder`.
- **The decoder is stricter than the legacy's on malformed plates (2026-11-30).** The legacy read any byte after the pay as more flags. A zero byte added at the end of a plate (an `A` typed after it) passes the checksum, because a CRC without a final XOR over a message and its own CRC is 0, so the legacy read the checksum's first byte as those flags and, when it was odd, turned on "hide temporary contracts". The legacy's encoders only ever wrote that byte as `1` and nothing after it, so here the byte must be `1` and the last. Measured against the legacy's code: every one of 5,000 valid plates reads the same; of 5,000 corrupted ones, both refuse every changed or removed character, and the only plates refused here that the legacy read are 588 with zeros added at the end. One case is left, with the format as it is: when the checksum's first byte happens to be 1 (one plate in 256), an added `A` reads as the same filters with "hide temporary contracts" on.
- **The format stays at version 6**, written byte for byte like the legacy's, so a plate made here also works on the legacy site while both are online.
