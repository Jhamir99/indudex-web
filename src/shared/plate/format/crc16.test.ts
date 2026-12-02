import { describe, expect, it } from "vitest";
import { crc16 } from "./crc16";

describe("crc16", () => {
  it("is CRC-16/CCITT-FALSE", () => {
    const check = new TextEncoder().encode("123456789");

    expect(crc16(check)).toBe(0x29b1);
    expect(crc16([])).toBe(0xffff);
  });
});
