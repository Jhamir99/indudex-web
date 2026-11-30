import { describe, expect, it } from "vitest";
import { refusal } from "../test-support";
import { fromBase64url, toBase64url } from "./base64url";

describe("base64url", () => {
  it("round-trips bytes of every length, with no padding", () => {
    for (let length = 0; length <= 10; length++) {
      const bytes = Uint8Array.from({ length }, (_, i) => (i * 97 + 13) & 255);
      const text = toBase64url(bytes);

      expect(text).toMatch(/^[A-Za-z0-9_-]*$/);
      expect(fromBase64url(text)).toEqual(bytes);
    }
  });

  it("uses the URL-safe letters for 62 and 63", () => {
    expect(toBase64url([0xfb, 0xff])).toBe("-_8");
  });

  it("refuses a last character whose spare bits are not zero", () => {
    expect(toBase64url([0xff])).toBe("_w");
    expect(refusal(() => fromBase64url("_x"))).toBe("wrong");
  });

  it("refuses a length no bytes can have", () => {
    expect(refusal(() => fromBase64url("A"))).toBe("wrong");
    expect(refusal(() => fromBase64url("AAAAA"))).toBe("wrong");
  });

  it("skips characters outside the alphabet, as the legacy does", () => {
    expect(fromBase64url(" _w\n")).toEqual(Uint8Array.from([0xff]));
  });
});
