// A profile to a plate and back: the legacy's format, version 6, byte for
// byte (app/lib/codec.ts at JustJans/indudex@9fba678; the layout is in
// docs/plate-format.md). Pure: it runs the same in the browser and in tests.
import type { CatalogueIds } from "./catalogue-ids";
import { fromBase64url, toBase64url } from "./format/base64url";
import { ByteReader } from "./format/byte-reader";
import { ByteWriter } from "./format/byte-writer";
import { crc16 } from "./format/crc16";
import { PlateError } from "./plate-error";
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
  type Profile,
  type ProfileInput,
} from "./profile";

// The room each catalogue has in a plate, in bytes of eight entries. A
// catalogue that outgrows its room needs a new version of the format.
export const FAMILY_BYTES = 10;
export const LANGUAGE_BYTES = 3;
export const DEGREE_BYTES = 4;

// The room of the fields that grew: families from 8 to 10 bytes in version 5,
// languages from 2 to 3 in version 6.
const familyBytes = (version: number) => (version >= 5 ? FAMILY_BYTES : 8);
const languageBytes = (version: number) => (version >= 6 ? LANGUAGE_BYTES : 2);

// Version 2 had two bits of posted window: any time, 7 days, 30 days.
const POSTED_V2 = [0, 7, 30] as const;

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

function readList(reader: ByteReader, catalogue: readonly string[]): string[] {
  const count = reader.varint();
  const ids: string[] = [];
  for (let i = 0; i < count; i++) {
    const id = catalogue[reader.varint()];
    // A position the reader's catalogue does not have yet is left out.
    if (id) ids.push(id);
  }
  return ids;
}

function readWords(reader: ByteReader): string[] {
  const count = reader.varint();
  const words: string[] = [];
  for (let i = 0; i < count; i++) words.push(reader.string(MAX_WORD_BYTES));
  return words;
}

// A plate's bytes without its checksum, once the checksum and the base64url
// check out; refused otherwise. Needs no catalogue, so it also tells whether
// a pasted text is a plate at all.
export function checkedBody(plate: string): Uint8Array {
  if (plate.length > MAX_PLATE_CHARS) throw new PlateError("wrong");
  const bytes = fromBase64url(plate);
  if (bytes.length < 4) throw new PlateError("too-short");

  const body = bytes.slice(0, bytes.length - 2);
  const given = (bytes[bytes.length - 2] << 8) | bytes[bytes.length - 1];
  if (crc16(body) !== given) throw new PlateError("wrong");
  return body;
}

// A plate of version 2 to 6 back to the profile the legacy reads for it; a
// plate that does not check out, or of a version this site cannot read, is
// refused with a PlateError.
export function decodePlate(plate: string, ids: CatalogueIds): Profile {
  const reader = new ByteReader(checkedBody(plate));
  const version = reader.byte();
  // Version 1 named 19 hand-made families that no longer exist.
  if (version < 2) throw new PlateError("earlier-version");
  if (version > PROFILE_VERSION) throw new PlateError("newer-version");

  const flags = reader.byte();
  const families = reader.bits(ids.families, familyBytes(version));
  const packed = reader.byte();
  const languages = reader.bits(ids.languages, languageBytes(version));
  const degrees = reader.bits(ids.degrees, DEGREE_BYTES);
  const countries = readList(reader, ids.countries);
  const roles = readWords(reader);
  const vetoes = readList(reader, ids.vetoes);
  const noWords = readWords(reader);

  // Version 2 ends here; 3 added the specialties and the town.
  let specialties: string[] = [];
  let place: ProfileInput["place"] = null;
  if (version >= 3) {
    specialties = readList(reader, ids.occupations);
    const townCountry = reader.varint();
    if (townCountry) {
      place = {
        cc: ids.countries[townCountry - 1],
        name: reader.string(MAX_PLACE_BYTES),
        lat: reader.int16() / 100,
        lon: reader.int16() / 100,
        km: RADIUS_KM[reader.byte()],
      };
    }
  }

  // Version 3 ends here; 4 added the work modes and the pay.
  const modes =
    version >= 4 ? MODES.filter((_, i) => flags & (1 << (4 + i))) : [];
  const payStated = version >= 4 && !!(flags & 128);
  const minPay = version >= 4 ? reader.varint() : 0;
  // More flags, present only when one is set. Stricter than the legacy,
  // which read any byte here: its encoders only ever wrote 1, and nothing
  // after it. Without this, a zero byte added at the end (an "A" typed after
  // a plate) passes the checksum and the checksum's first byte is read as
  // these flags, turning on "hide temporary contracts" half the time.
  let more = 0;
  if (!reader.atEnd) {
    more = reader.byte();
    if (more !== 1 || !reader.atEnd) throw new PlateError("wrong");
  }
  const posted =
    version === 2
      ? POSTED_V2[(flags >> 1) & 3]
      : POSTED_STEPS[(flags >> 1) & 7];

  return normaliseProfile({
    families,
    specialties,
    countries,
    place,
    languages,
    degrees,
    level: LEVELS[packed >> 6],
    maxYears: MAX_YEARS_STEPS[(packed >> 3) & 7],
    highest: HIGHEST[packed & 3],
    remote: !!(flags & 1),
    posted: posted || 0,
    modes,
    minPay,
    payStated,
    noTemp: !!(more & 1),
    roles,
    vetoes,
    noWords,
  });
}
