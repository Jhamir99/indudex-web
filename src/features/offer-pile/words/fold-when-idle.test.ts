import { describe, expect, it } from "vitest";
import type { Offer } from "../pile/pile-files";
import { fixtureOffers } from "../test-fixtures";
import { foldWhenIdle } from "./fold-when-idle";
import { isFolded } from "./words";

const copies = (n: number): Offer[] => {
  const real = fixtureOffers("latest.json").offers;
  return Array.from({ length: n }, (_, i) => ({
    ...(real[i % real.length] as Offer),
    id: `o${i}`,
  }));
};

describe("folding a result's offers while the browser is idle (T014)", () => {
  it("folds every offer, a chunk at a time", async () => {
    const offers = copies(1_200);
    await foldWhenIdle(
      offers,
      () => "",
      () => true,
    );
    expect(offers.every(isFolded)).toBe(true);
  });

  it("stops when a newer search begins", async () => {
    const offers = copies(1_200);
    let chunks = 0;
    await foldWhenIdle(
      offers,
      () => "",
      () => ++chunks <= 1,
    );
    expect(offers.filter(isFolded)).toHaveLength(500);
  });
});
