// A profile to a plate and back: the legacy's format, version 6, byte for
// byte (app/lib/codec.ts at JustJans/indudex@9fba678; the layout is in
// docs/plate-format.md). Pure: it runs the same in the browser and in tests.
import type { CatalogueIds } from "./catalogue-ids";
import { toBase64url } from "./format/base64url";
import { ByteWriter } from "./format/byte-writer";
import { crc16 } from "./format/crc16";
import {
  HIGHEST,
  LEVELS,
  MAX_PLACE_BYTES,
  MAX_WORD_BYTES,
  MAX_YEARS_STEPS,
  MODES,
  normaliseProfile,
  POSTED_STEPS,
  PROFILE_VERSION,
  RADIUS_KM,
  type ProfileInput,
} from "./profile";

// The room each catalogue has in a plate, in bytes of eight entries. A
// catalogue that outgrows its room needs a new version of the format.
export const FAMILY_BYTES = 10;
export const LANGUAGE_BYTES = 3;
export const DEGREE_BYTES = 4;

// The fullest profile makes a plate of about 2,300 letters; anything past
// 4,000 is no plate, and is refused before it is read.
export const MAX_PLATE_CHARS = 4000;

// The flags byte: bit 0 remote is fine, bits 1-3 the posted window, bits 4-6
// the work modes, bit 7 only offers that state pay.
function flagsOf(profile: ReturnType<typeof normaliseProfile>): number {
  const modes = MODES.reduce(
    (bits, mode, i) => bits | (profile.modes.includes(mode) ? 1 << (4 + i) : 0),
    0,
  );
  return (
    (profile.remote ? 1 : 0) |
    (POSTED_STEPS.indexOf(profile.posted) << 1) |
    modes |
    (profile.payStated ? 128 : 0)
  );
}

// The positions of the ids the catalogue has, in the given order; an id it
// does not have (a newer catalogue's) is left out.
function positions(ids: readonly string[], catalogue: readonly string[]) {
  return ids
    .map((id) => catalogue.indexOf(id))
    .filter((position) => position >= 0);
}

function writeList(writer: ByteWriter, values: readonly number[]) {
  writer.varint(values.length);
  for (const value of values) writer.varint(value);
}

function writeWords(writer: ByteWriter, words: readonly string[]) {
  writer.varint(words.length);
  for (const word of words) writer.string(word, MAX_WORD_BYTES);
}

export function encodePlate(input: ProfileInput, ids: CatalogueIds): string {
  const profile = normaliseProfile(input);
  const writer = new ByteWriter();

  writer.byte(PROFILE_VERSION);
  writer.byte(flagsOf(profile));
  writer.bits(profile.families, ids.families, FAMILY_BYTES);
  writer.byte(
    (LEVELS.indexOf(profile.level) << 6) |
      (MAX_YEARS_STEPS.indexOf(profile.maxYears) << 3) |
      HIGHEST.indexOf(profile.highest),
  );
  writer.bits(profile.languages, ids.languages, LANGUAGE_BYTES);
  writer.bits(profile.degrees, ids.degrees, DEGREE_BYTES);
  writeList(writer, positions(profile.countries, ids.countries));
  writeWords(writer, profile.roles);
  writeList(writer, positions(profile.vetoes, ids.vetoes));
  writeWords(writer, profile.noWords);
  writeList(writer, positions(profile.specialties, ids.occupations));

  // The town: its country's position plus one (0 = no town), its name, its
  // coordinates in hundredths of a degree and the distance's step.
  const town = profile.place;
  const townCountry = town ? ids.countries.indexOf(town.cc) : -1;
  if (!town || townCountry < 0) {
    writer.varint(0);
  } else {
    writer.varint(townCountry + 1);
    writer.string(town.name, MAX_PLACE_BYTES);
    writer.int16(town.lat * 100);
    writer.int16(town.lon * 100);
    writer.byte(RADIUS_KM.indexOf(town.km));
  }

  writer.varint(profile.minPay);
  // More flags, only when one is set, so a plate without them stays as it
  // was (bit 0: hide temporary contracts).
  if (profile.noTemp) writer.byte(1);

  const crc = crc16(writer.bytes);
  writer.byte(crc >> 8);
  writer.byte(crc);
  return toBase64url(writer.bytes);
}
