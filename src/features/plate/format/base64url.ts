// RFC 4648 base64url without padding, as the legacy's app/lib/codec.ts
// (JustJans/indudex@9fba678) writes and reads it.
//
// Not the built-in Uint8Array.toBase64 / fromBase64: they reached every engine
// only in September 2025 (Chrome 140; Safari 18.2, Firefox 133 before), and a
// phone that cannot update would read no plate at all. Revisit when they are
// Baseline "widely available" (about March 2028).
import { PlateError } from "../plate-error";

const ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function toBase64url(bytes: ArrayLike<number>): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const n =
      (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out +=
      ALPHABET[n >> 18] +
      ALPHABET[(n >> 12) & 63] +
      (i + 1 < bytes.length ? ALPHABET[(n >> 6) & 63] : "") +
      (i + 2 < bytes.length ? ALPHABET[n & 63] : "");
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
    buffer = ((buffer << 6) | ALPHABET.indexOf(character)) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 255);
    }
  }
  if (bits >= 6 || buffer & ((1 << bits) - 1)) throw new PlateError("wrong");
  return Uint8Array.from(out);
}
