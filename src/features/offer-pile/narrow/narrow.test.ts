import { describe, expect, it, vi } from "vitest";
import type { Offer } from "../pile/pile-files";
import { fixtureOffers } from "../test-fixtures";
import { wordsOf } from "../words/words";
import { countryOfArea, inAreas } from "./areas";
import { narrow } from "./narrow";

const NOW = Date.parse("2026-12-02T12:00:00Z");
const offer = (fields: Partial<Offer>): Offer => ({
  id: "o",
  t: "Ingeniero",
  c: "Acme",
  l: "",
  cc: "es",
  ci: "",
  d: "2026-12-01",
  u: "https://example.org/1",
  s: "test",
  f: ["2144"],
  ...fields,
});
const none = () => "";

describe("regions and provinces (the legacy's areas)", () => {
  it("are NUTS codes an offer's own begins with, its country's only", () => {
    expect(countryOfArea("ES51")).toBe("es");
    expect(countryOfArea("EL30")).toBe("gr");
    expect(countryOfArea("UKI3")).toBe("gb");
    expect(inAreas({ cc: "es", n: "ES511" }, ["ES51"])).toBe(true);
    expect(inAreas({ cc: "es", n: "ES300" }, ["ES51"])).toBe(false);
    expect(inAreas({ cc: "es" }, ["ES51"])).toBe(false);
    expect(inAreas({ cc: "fr", n: "FR101" }, ["ES51"])).toBe(true);
    expect(inAreas({ cc: "es", n: "ES300" }, [])).toBe(true);
  });
});

describe("narrowing a list without the network (FR-15)", () => {
  it("narrows by region, then posting window, then words, counting each", () => {
    const offers = [
      offer({ id: "girona", n: "ES512", t: "PLC Programmer" }),
      offer({ id: "madrid", n: "ES300", t: "PLC Programmer" }),
      offer({ id: "old", n: "ES511", d: "2026-10-01", t: "PLC Programmer" }),
      offer({
        id: "seen",
        n: "ES511",
        d: "",
        fs: "2026-11-30",
        t: "Electrician",
      }),
      offer({ id: "undated", n: "ES511", d: "", t: "PLC tecnico" }),
    ];
    const result = narrow(offers, {
      areas: ["ES51"],
      posted: 7,
      words: wordsOf("plc"),
      countryName: none,
      now: NOW,
    });
    expect(result.offers.map((o) => o.id)).toEqual(["girona", "undated"]);
    expect(result.left).toEqual({ REGION: 1, POSTED: 1, WORDS: 1 });
  });

  it("makes no request while words are typed over 20,000 offers", () => {
    const fetching = vi.spyOn(globalThis, "fetch");
    const real = fixtureOffers("latest.json").offers;
    const many = Array.from({ length: 20_000 }, (_, i) => ({
      ...(real[i % real.length] as Offer),
      id: `o${i}`,
    }));
    for (const typed of ["i", "in", "ing", "inge", "ingen", "ingenieur"])
      narrow(many, {
        areas: [],
        posted: 0,
        words: wordsOf(typed),
        countryName: none,
        now: NOW,
      });
    expect(fetching).not.toHaveBeenCalled();
    fetching.mockRestore();
  });
});
