import { bitOf, fitsField } from "./bitfield";

const encoder = new TextEncoder();

// Writes the few kinds of values a plate holds, as the legacy's Writer.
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

  // An id the catalogue does not have, or a position past the field, is left out.
  bits(ids: readonly string[], catalogue: readonly string[], size: number) {
    const field = new Array<number>(size).fill(0);
    for (const id of ids) {
      const position = catalogue.indexOf(id);
      if (!fitsField(position, size)) continue;
      const { byte, mask } = bitOf(position);
      field[byte] |= mask;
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
