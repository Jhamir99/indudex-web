// CRC-16/CCITT-FALSE (polynomial 0x1021, starting at 0xFFFF): the two bytes
// at the end of a plate that catch a typo anywhere in it, as the legacy.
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
