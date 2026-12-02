# Tasks: Plate

> Paths: the plate's code moved from `src/features/plate/` to `src/shared/plate/` on 2026-12-02 (`004-offer-pile` T001), since the search, the filters and the CV reader all use it. The paths below are as built.

Generated from `spec.md` and `plan.md`. Tasks are ordered by dependency, name the functional requirements (FR) they cover and have a verifiable "Done when". Tick the box only when the "Done when" is true. Each takes 20-45 minutes; split one if it does not fit in one sitting.

**Check for every task:** `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test:run` is green; T010 also runs `pnpm test:e2e`.

**Depends:** `002-site-shell` (done). Plan approved, including its section 8.

## Tasks

- [x] **T001 — Move `useLocationHash` to `src/shared`** · FR: FR-6 (enabler)
      Done when: `src/shared/use-location-hash.ts` and its test live there, `language-menu.tsx` imports it from there, nothing is left under `src/features/site-shell` for it, and the site shell's unit and e2e tests still pass.
- [x] **T002 — Catalogue ids fixture** · FR: FR-5
      Done when: `src/features/plate/catalogue-ids.ts` declares `CatalogueIds`; `test-fixtures/catalogue-ids.json` holds indudex-scrapper's `catalogues/positions.json` lists (families, countries, languages, degrees, vetoes, occupations) with a header naming its source and date; a test checks each list starts with the legacy's `catalogue-order.json` lists (copied into the fixture's header as the reference prefix) and has no repeats.
- [x] **T003 — Bytes: base64url, CRC-16, writer and reader** · FR: FR-2, FR-4 (split into `format/` on 2026-11-30)
      Done when: `bytes.ts` ports the legacy's `toBase64url`, `fromBase64url` (strict), `crc16`, `Writer` and `Reader` as `ByteWriter`/`ByteReader`; `bytes.test.ts` passes for the cases of plan section 6 (round trip, strict last character, `"123456789"` → `0x29B1`, varint edges, word cut between characters).
- [x] **T004 — Profile and its normalising rules** · FR: FR-1
      Done when: `profile.ts` ports `Profile`, its value lists, `normaliseProfile`, `isEmptyProfile` and `familyOfSpecialty`; `profile.test.ts` covers every rule of FR-1 and the spec's edge cases about towns and words.
- [x] **T005 — Encoder** · FR: FR-2, FR-5 · Depends: T002, T003, T004
      Done when: `encodePlate` writes version 6 as the legacy (optional trailing flags only when set; unknown ids left out); tests show an empty profile's plate is at most 39 characters, a typical one under 150, and the fullest under 4,000.
- [x] **T006 — Decoder** · FR: FR-3, FR-4, FR-5 · Depends: T005
      Done when: `decodePlate` reads versions 2 to 6 with the legacy's branches and throws `PlateError` with `wrong`, `too-short`, `earlier-version` or `newer-version`; tests cover round trips, the refusals of FR-4 (changed, missing, added character; junk; empty; a 5 MB plate refused in under 100 ms), positions past the catalogue ignored, and the legacy's hand-written plates of versions 2 to 5 from `test/codec.test.mjs`.
- [x] **T007 — Golden plates from the legacy's encoder** · FR: FR-2, FR-3 · Depends: T006
      Done when: `scripts/legacy-plates.mts <legacy checkout>` writes `test-fixtures/legacy-plates.json` (profiles touching every field and boundary, each with the plate the legacy made, plus the legacy's hand-written v2-v5 plates), the fixture is committed with the legacy commit it came from, and a test decodes every plate to its profile and encodes every profile to its plate.
- [x] **T008 — The plate in the address** · FR: FR-6 · Depends: T001
      Done when: `plateFromHash`, `hashWithPlate` and `writePlate` (replaceState + `hashchange`) and the `usePlate` hook exist; tests cover `#p=…`, other parts kept, `p` removed for an empty plate, no history entry, and the hook updating after `writePlate`.
- [x] **T009 — A pasted plate** · FR: FR-7 · Depends: T003
      Done when: `isPlate` and `plateFromPasted` recognise a plate alone, with `p=` and with `#p=`, and not ordinary words; tested.
- [x] **T010 — The plate across languages, end to end** · FR: FR-6, NFR "same in every locale" · Depends: T008
      Done when: `e2e/plate.spec.ts` opens `/es#p=<a fixture plate>&q=x`, switches to Català with the language menu and finds the same `#p=…&q=x` under `/cat`, on mobile, tablet and desktop.
- [x] **T011 — Close 003-plate** · FR: FR-1 to FR-7 · Depends: T007, T009, T010
      Done when: the check for every task and `pnpm test:e2e` are green; `docs/plate-format.md` documents version 6 and its history; `CLAUDE.md`, `MEMORY.md` and `features/README.md` are updated as in plan section 7.
