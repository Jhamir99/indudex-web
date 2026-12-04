import { describe, expect, it } from "vitest";
import ids from "@/shared/plate/test-fixtures/catalogue-ids.json";
import { decodePlate } from "@/shared/plate/codec";
import { similarHash } from "./similar-search";

describe("similarHash (spec FR-4)", () => {
  const plate = (hash: string) =>
    decodePlate(new URLSearchParams(hash.slice(1)).get("p")!, ids.ids);

  it("searches the offer's known occupations in its country", () => {
    expect(plate(similarHash(["7212", "9999"], "fr", ids.ids))).toMatchObject({
      families: ["7212"],
      countries: ["fr"],
    });
  });

  it("leaves out a country the catalogue does not hold (remote, none)", () => {
    expect(plate(similarHash(["7212"], "xx", ids.ids))).toMatchObject({
      families: ["7212"],
      countries: [],
    });
    expect(similarHash(["9999"], "zz", ids.ids)).toBe("");
  });
});
