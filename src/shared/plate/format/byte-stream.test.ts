import { describe, expect, it } from "vitest";
import { refusal } from "../test-support";
import { ByteReader } from "./byte-reader";
import { ByteWriter } from "./byte-writer";

function readerOf(writer: ByteWriter): ByteReader {
  return new ByteReader(Uint8Array.from(writer.bytes));
}

describe("ByteWriter and ByteReader", () => {
  it("round-trip varints at their byte boundaries", () => {
    const values = [0, 1, 127, 128, 16_383, 16_384, 2 ** 28 - 1];
    const writer = new ByteWriter();
    values.forEach((value) => writer.varint(value));

    const reader = readerOf(writer);
    expect(values.map(() => reader.varint())).toEqual(values);
    expect(reader.atEnd).toBe(true);
  });

  it("write a varint in as few bytes as it needs", () => {
    const writer = new ByteWriter();
    writer.varint(127);
    writer.varint(128);

    expect(writer.bytes).toEqual([0x7f, 0x80, 0x01]);
  });

  it("refuse a varint longer than five bytes", () => {
    const reader = new ByteReader(
      Uint8Array.from([0x80, 0x80, 0x80, 0x80, 0x80, 0x01]),
    );

    expect(refusal(() => reader.varint())).toBe("wrong");
  });

  it("round-trip signed 16-bit numbers", () => {
    const values = [0, 1, -1, 4326, -883, 32_767, -32_768];
    const writer = new ByteWriter();
    values.forEach((value) => writer.int16(value));

    const reader = readerOf(writer);
    expect(values.map(() => reader.int16())).toEqual(values);
  });

  it("write a set as a bitfield over the catalogue and read it back", () => {
    const catalogue = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
    const writer = new ByteWriter();
    writer.bits(["i", "a", "unknown"], catalogue, 2);

    expect(writer.bytes).toEqual([0b0000_0001, 0b0000_0001]);
    expect(readerOf(writer).bits(catalogue, 2)).toEqual(["a", "i"]);
  });

  it("leave out a position past the field", () => {
    const catalogue = Array.from({ length: 10 }, (_, i) => `id${i}`);
    const writer = new ByteWriter();
    writer.bits(["id0", "id9"], catalogue, 1);

    expect(writer.bytes).toEqual([1]);
  });

  it("ignore a bit for a position the reader's catalogue does not have yet", () => {
    const writer = new ByteWriter();
    writer.bits(["a", "c"], ["a", "b", "c"], 1);

    expect(readerOf(writer).bits(["a", "b"], 1)).toEqual(["a"]);
  });

  it("round-trip a word, trimmed", () => {
    const writer = new ByteWriter();
    writer.string("  naval architect ", 24);

    expect(readerOf(writer).string(24)).toBe("naval architect");
  });

  it("cut a word between two characters, never inside one", () => {
    const writer = new ByteWriter();
    // "ó" takes two bytes, the 8th and 9th: cut at 9 bytes, it goes whole.
    writer.string("producción", 9);

    expect(readerOf(writer).string(24)).toBe("producci");
  });

  it("refuse a word longer than its limit", () => {
    const writer = new ByteWriter();
    writer.string("x".repeat(30), 30);

    expect(refusal(() => readerOf(writer).string(24))).toBe("wrong");
  });

  it("say when the bytes end before their content does", () => {
    expect(refusal(() => new ByteReader(new Uint8Array()).byte())).toBe(
      "too-short",
    );
    expect(
      refusal(() => new ByteReader(Uint8Array.from([5, 104])).string(24)),
    ).toBe("too-short");
  });
});
