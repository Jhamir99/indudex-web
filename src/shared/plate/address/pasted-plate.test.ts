import { describe, expect, it } from "vitest";
import type { CatalogueIds } from "../catalogue-ids";
import { encodePlate } from "../codec";
import catalogues from "../test-fixtures/catalogue-ids.json";
import { isPlate, plateFromPasted } from "./pasted-plate";

const ids: CatalogueIds = catalogues.ids;
const plate = encodePlate({ families: ["2144"], countries: ["es"] }, ids);

describe("plateFromPasted", () => {
  it.each([
    ["a plate alone", plate],
    ["a plate with spaces around", `  ${plate}\n`],
    ["p= in front", `p=${plate}`],
    ["#p= in front", `#p=${plate}`],
    ["the part after # with other parts", `#q=naval&p=${plate}&r=50`],
    ["a whole address", `https://indudex.com/es#q=naval&p=${plate}`],
  ])("finds the plate in %s", (_, pasted) => {
    expect(plateFromPasted(pasted)).toBe(plate);
  });

  it.each([
    ["an ordinary word", "engineer"],
    ["a word of base64url letters", "engineering"],
    ["words", "naval architect"],
    [
      "a plate with a character changed",
      `${plate.slice(0, -1)}${plate.endsWith("A") ? "B" : "A"}`,
    ],
    ["an address without a plate", "https://indudex.com/es#q=naval"],
    ["nothing", "   "],
  ])("finds none in %s", (_, pasted) => {
    expect(plateFromPasted(pasted)).toBeNull();
  });
});

describe("isPlate", () => {
  it("takes a plate of an earlier version for a plate (the decoder says why it is refused)", () => {
    expect(isPlate("AgQAAAAAAAAAAAAAAAAAAAAAAAAAWtg")).toBe(true);
  });

  it("does not take text with characters outside base64url", () => {
    expect(isPlate(`${plate} `)).toBe(false);
    expect(isPlate(`${plate.slice(0, 5)} ${plate.slice(5)}`)).toBe(false);
  });
});
