// A set of catalogue entries as a bitfield of `size` bytes: position p of the
// catalogue is bit (p mod 8) of byte (p div 8). Shared by the writer and the
// reader, so they cannot disagree on where an entry lives.
export function bitOf(position: number): { byte: number; mask: number } {
  return { byte: position >> 3, mask: 1 << (position & 7) };
}

// Whether a position fits a field of `size` bytes.
export function fitsField(position: number, size: number): boolean {
  return position >= 0 && position < size * 8;
}
