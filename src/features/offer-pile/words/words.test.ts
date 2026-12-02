import { describe, expect, it } from "vitest";
import {
  companyToken,
  holdsWord,
  isExpired,
  matchesWords,
  wordsOf,
} from "./words";

// The legacy's test/search.test.mjs, its cases of words and expiry (its order's cases are in judge/order.test.ts).
const name = (cc: string) => ({ es: "Spain", se: "Sweden" })[cc] ?? "";
const offer = {
  t: "Ingeniero/a Mecánico",
  c: "Acme Naval",
  ci: "Cádiz",
  l: "Cádiz, Andalucía, Spain",
  cc: "es",
};

describe("words typed (FR-12)", () => {
  it("are folded and split on spaces and commas, a one-letter word left out", () => {
    expect(wordsOf("  Mecánico, cadiz ")).toEqual(["mecanico", "cadiz"]);
    expect(wordsOf("a")).toEqual([]);
  });

  it("must each be found across the title, employer, town, place and country", () => {
    expect(matchesWords(offer, wordsOf("mecanico cadiz"), name)).toBe(true);
    expect(matchesWords(offer, wordsOf("naval spain"), name)).toBe(true);
    expect(matchesWords(offer, wordsOf("mecanico bilbao"), name)).toBe(false);
    expect(
      matchesWords(
        { ...offer, m: [["Bilbao", 43.26, -2.93]] },
        wordsOf("mecanico bilbao"),
        name,
      ),
    ).toBe(true);
    expect(matchesWords(offer, [], name)).toBe(true);
  });

  it("count whole when of three letters or fewer, inside compounds when longer", () => {
    expect(
      matchesWords(
        { t: "Ingeniero de procesos", c: "Academic Work" },
        wordsOf("cad"),
        name,
      ),
    ).toBe(false);
    expect(
      matchesWords(
        { t: "Planificador de la cadena de suministro", c: "Mercadona" },
        wordsOf("CAD"),
        name,
      ),
    ).toBe(false);
    expect(
      matchesWords({ t: "Delineante CAD/BIM", c: "X" }, wordsOf("cad"), name),
    ).toBe(true);
    expect(
      matchesWords({ t: "CNC-Dreher (m/w/d)", c: "X" }, wordsOf("cnc"), name),
    ).toBe(true);
    expect(
      matchesWords(
        { t: "Servicetechniker", c: "X" },
        wordsOf("techniker"),
        name,
      ),
    ).toBe(true);
    expect(holdsWord("it-systemadministrator", "it")).toBe(true);
    expect(holdsWord("kitchen", "it")).toBe(false);
  });

  it("find a company by its key, and only its own offers", () => {
    expect([
      companyToken("Siemens Energy AG"),
      companyToken("SIEMENS ENERGY"),
      companyToken("A"),
    ]).toEqual(["@siemens_energy", "@siemens_energy", ""]);
    expect(
      matchesWords({ t: "Backend", c: "Alan" }, [companyToken("Alan")], name),
    ).toBe(true);
    expect(
      matchesWords(
        { t: "Alan Turing Fellow", c: "Palantir" },
        [companyToken("Alan")],
        name,
      ),
    ).toBe(false);
  });
});

describe("expired offers (FR-10)", () => {
  it("are those whose last day has passed; the last day itself is open", () => {
    expect(isExpired({ x: "2026-01-01" }, "2026-09-04")).toBe(true);
    expect(isExpired({ x: "2026-12-31" }, "2026-09-04")).toBe(false);
    expect(isExpired({}, "2026-09-04")).toBe(false);
    expect(isExpired({ x: "2026-09-04" }, "2026-09-04")).toBe(false);
    expect(isExpired({ x: "2026-12-01" }, "2026-12-02")).toBe(true);
    expect(isExpired({ x: "2026-12-03" }, "2026-12-02")).toBe(false);
  });
});
