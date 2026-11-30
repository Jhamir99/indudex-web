import { PlateError } from "../plate-error";
import { bitOf, fitsField } from "./bitfield";

const decoder = new TextDecoder();

// Reads what ByteWriter writes, as the legacy's Reader; running past the end
// is a plate too short, a value that cannot be is a wrong plate.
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
    return catalogue.filter((_, position) => {
      if (!fitsField(position, size)) return false;
      const { byte, mask } = bitOf(position);
      return (field[byte] & mask) !== 0;
    });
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
