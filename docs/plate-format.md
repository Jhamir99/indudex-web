# The plate format

The plate is the visitor's whole search profile packed into a short code after the `#` of the address (`#p=<plate>`), so it can be copied, pasted and bookmarked and never reaches a server. This is **version 6**, the legacy site's format byte for byte (`app/lib/codec.ts` at JustJans/indudex@9fba678; its `docs/CODEC.md` was left at version 5). Implemented in `src/features/plate/` (`codec.ts`, `format/`, `profile.ts`), held to plates made by the legacy's own code (`test-fixtures/legacy-plates.json`, `scripts/legacy-plates.mts`).

## Layout

The plate is base64url (`A-Z a-z 0-9 - _`, no padding) of these bytes:

| Bytes                    | Content                                                                                                                                                                                                                                                                                                                      |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1                        | version, `0x06`                                                                                                                                                                                                                                                                                                              |
| 1                        | flags: bit 0 = offers with no fixed country (remote) are fine; bits 1-3 = posted within (0 any time, 1 = a day, 2 = 3 days, 3 = 7 days, 4 = 30 days, 5 = 90 days); bits 4-6 = work modes wanted (on-site, hybrid, remote; none = any); bit 7 = only offers that state pay                                                    |
| 10                       | families (ISCO-08 unit groups), one bit per position in the families catalogue                                                                                                                                                                                                                                               |
| 1                        | level (2 bits: any, junior, mid, senior) · years cap (3 bits: none, 1, 2, 3, 5, 7, 10, 15) · highest degree (2 bits: none, bachelor, master, phd)                                                                                                                                                                            |
| 3                        | languages, one bit per position in the languages catalogue                                                                                                                                                                                                                                                                   |
| 4                        | degrees held, one bit per position in the degrees catalogue                                                                                                                                                                                                                                                                  |
| varint n, then n varints | countries as positions in the countries catalogue, in the visitor's order of preference                                                                                                                                                                                                                                      |
| varint n, then n words   | role words (each: varint length + UTF-8, at most 24 bytes, cut between characters; at most 8)                                                                                                                                                                                                                                |
| varint n, then n varints | deal-breaker chips as positions in the vetoes catalogue                                                                                                                                                                                                                                                                      |
| varint n, then n words   | deal-breaker words, as the role words                                                                                                                                                                                                                                                                                        |
| varint n, then n varints | specialties: ESCO occupations as positions in the occupations catalogue (each brings its family, the first four digits of its code)                                                                                                                                                                                          |
| varint, then the town    | a town and a distance: its country's position plus one (0 = no town, and nothing follows), its name (UTF-8, at most 60 bytes), latitude and longitude in hundredths of a degree (two signed 16-bit numbers, big-endian), and the distance's step (one byte: 5, 10, 25, 50 or 100 km). The town's country joins the countries |
| varint                   | the minimum pay, in thousands of euros a year (0 = none; at most 999)                                                                                                                                                                                                                                                        |
| 0 or 1                   | more flags, only when one is set: `0x01` = hide temporary contracts                                                                                                                                                                                                                                                          |
| 2                        | CRC-16/CCITT-FALSE of everything before, big-endian                                                                                                                                                                                                                                                                          |

Bitfields: position p of the catalogue is bit (p mod 8) of byte (p div 8); a position past the field is left out of the plate, and a set bit for a position the reader's catalogue does not have yet is ignored. Varints: seven bits a byte, the high bit saying another follows.

The base64url is strict (RFC 4648, 3.5): the bits left over after the last byte must be zero, so a changed last character is refused like any other. Characters outside the alphabet are skipped before decoding, as the legacy did; the checksum then decides.

Sizes (measured on the golden plates): an empty profile is 39 characters; a typical one (two families, two specialties, three countries, a town, words) 142; the median of the golden set 76; the fullest possible profile 2,220. A plate longer than 4,000 characters is refused before it is read.

## Rules that keep plates meaning the same

- The catalogues (families, countries, languages, degrees, vetoes, occupations) only grow at their end and are never reordered: a plate names entries by position. indudex-scrapper's processor owns them and guards their order (`catalogues/positions.json`); this repo's test fixture checks its copy starts with the legacy's recorded order.
- An id unknown to the encoder is left out; a position unknown to the decoder is ignored.
- A catalogue that outgrows its room (families 80, languages 24, degrees 32) needs a new version of the format.
- A change of layout is a new version byte.

## How this repo reads plates differently from the legacy

Only malformed plates are read differently; every plate the legacy's encoders made reads the same.

- **The extra flags byte must be `0x01` and the last byte before the checksum.** The legacy read any byte there. A zero byte added after a plate (an `A` typed at its end) passes the checksum, because a CRC without a final XOR over a message and its own CRC is 0, and the legacy then read the checksum's first byte as these flags, turning on "hide temporary contracts" when it was odd. The legacy's encoders only ever wrote `0x01`, and nothing after it. One case is left with the format as it is: when the checksum's first byte happens to be `0x01` (one plate in 256), an added `A` reads as the same filters with that flag on.
- **A pasted text is a plate when its base64url and checksum check out**, not when it is 8 or more base64url letters (the legacy took "engineering" for a plate).

## History

- **Version 6 (2026-11-15).** Room for 24 languages instead of 16, for Catalan, the 17th: the languages take 3 bytes. The rest as in version 5.
- **Version 5 (2026-10-07).** Room for 80 families instead of 64, for the skilled trades: the families take 10 bytes. The rest as in version 4.
- **Version 4 (2026-09-23).** The work modes wanted, in the flags' four free bits with "only offers that state pay", and a minimum yearly pay after the town. A version-3 plate has those bits clear and ends at its town: no work mode, no pay filter.
- **Version 3 (2026-09-22).** Specialties inside the families (ESCO's occupations), a town and a distance around it (the town travels with its coordinates, so a bookmark does not depend on the day's offers), and posted windows of a day, three days and ninety days (the field grew to three bits). A version-2 plate is read as before: its posted field is two bits of 0, 7 and 30 days, and it has no specialties and no town.
- **Version 2 (2026-09-05).** Families became the ISCO-08 unit groups of the vertical, so the family field grew from 4 to 8 bytes.
- **Version 1 (2026-09-04).** 19 hand-made families in a 4-byte field. Refused: its families no longer exist, and the visitor is asked to make a new plate.
