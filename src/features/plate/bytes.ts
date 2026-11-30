// The plate's bytes: base64url, a checksum, and a writer and a reader of the
// few kinds of values a plate holds. Ported from the legacy's app/lib/codec.ts
// (JustJans/indudex@9fba678) byte for byte: a plate written here is the
// legacy's, and the other way round.
import { PlateError } from "./plate-error";

const BASE64URL =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// RFC 4648 base64url, without padding.
export function toBase64url(bytes: ArrayLike<number>): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n =
      (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out +=
      BASE64URL[n >> 18] +
      BASE64URL[(n >> 12) & 63] +
      (i + 1 < bytes.length ? BASE64URL[(n >> 6) & 63] : "") +
      (i + 2 < bytes.length ? BASE64URL[n & 63] : "");
  }
  return out;
}

// Strict, as RFC 4648 (3.5) allows: the bits left over after the last byte
// must be zero, so a changed last character cannot pass as the same plate.
// Characters outside the alphabet (a space in a pasted plate) are skipped,
// as the legacy does; the checksum then decides.
export function fromBase64url(text: string): Uint8Array {
  const clean = text.replace(/[^A-Za-z0-9\-_]/g, "");
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of clean) {
    buffer = ((buffer << 6) | BASE64URL.indexOf(character)) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 255);
    }
  }
  if (bits >= 6 || buffer & ((1 << bits) - 1)) throw new PlateError("wrong");
  return Uint8Array.from(out);
}

// CRC-16/CCITT-FALSE: two bytes that catch a typo anywhere in the plate.
export function crc16(bytes: Iterable<number>): number {
  let crc = 0xffff;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export class ByteWriter {
  readonly bytes: number[] = [];

  byte(value: number) {
    this.bytes.push(value & 255);
  }

  // Seven bits a byte, the high bit saying another byte follows.
  varint(value: number) {
    let rest = Math.max(0, Math.floor(value));
    do {
      let byte = rest & 127;
      rest >>>= 7;
      if (rest) byte |= 128;
      this.byte(byte);
    } while (rest);
  }

  // A set of catalogue entries as a bitfield of `size` bytes: position p of
  // the catalogue is bit (p mod 8) of byte (p div 8). An id the catalogue does
  // not have, or a position past the field, is left out.
  bits(ids: readonly string[], catalogue: readonly string[], size: number) {
    const field = new Array<number>(size).fill(0);
    for (const id of ids) {
      const position = catalogue.indexOf(id);
      if (position >= 0 && position < size * 8) {
        field[position >> 3] |= 1 << (position & 7);
      }
    }
    for (const byte of field) this.byte(byte);
  }

  // Length, then UTF-8. A word cut to fit is cut between two characters, never
  // inside one ("producci", not "producci�"): the bytes that continue a
  // character (10xxxxxx) go with it.
  string(text: string, maxBytes: number) {
    let bytes = encoder.encode(text.trim());
    if (bytes.length > maxBytes) {
      let end = maxBytes;
      while (end > 0 && (bytes[end] & 0xc0) === 0x80) end--;
      bytes = bytes.slice(0, end);
    }
    this.varint(bytes.length);
    for (const byte of bytes) this.byte(byte);
  }

  // A signed 16-bit number, big-endian.
  int16(value: number) {
    const bits = Math.round(value) & 0xffff;
    this.byte(bits >> 8);
    this.byte(bits);
  }
}

export class ByteReader {
  private index = 0;

  constructor(private readonly bytes: Uint8Array) {}

  get atEnd(): boolean {
    return this.index >= this.bytes.length;
  }

  byte(): number {
    if (this.index >= this.bytes.length) throw new PlateError("too-short");
    return this.bytes[this.index++];
  }

  varint(): number {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = this.byte();
      value |= (byte & 127) << shift;
      shift += 7;
      if (shift > 28) throw new PlateError("wrong");
    } while (byte & 128);
    return value >>> 0;
  }

  // The ids whose bit is set; a bit for a position the catalogue does not
  // have yet (a plate made with a longer catalogue) is ignored.
  bits(catalogue: readonly string[], size: number): string[] {
    const field: number[] = [];
    for (let i = 0; i < size; i++) field.push(this.byte());
    return catalogue.filter(
      (_, position) =>
        position < size * 8 && field[position >> 3] & (1 << (position & 7)),
    );
  }

  string(maxBytes: number): string {
    const length = this.varint();
    if (length > maxBytes) throw new PlateError("wrong");
    const bytes = this.bytes.slice(this.index, this.index + length);
    if (bytes.length < length) throw new PlateError("too-short");
    this.index += length;
    return decoder.decode(bytes);
  }

  int16(): number {
    const bits = (this.byte() << 8) | this.byte();
    return bits >= 0x8000 ? bits - 0x10000 : bits;
  }
}
