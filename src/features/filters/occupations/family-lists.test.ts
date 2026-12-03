import { describe, expect, it } from "vitest";
import { testPile } from "../test-pile";
import { familyGroups, specialtiesOf } from "./family-lists";

const pile = testPile();
const belgium = (id: string) => pile.index.families[id]?.countries.be?.n ?? 0;

describe("the occupations' lists (FR-7)", () => {
  it("lists each group's families with offers in the countries ticked, the fullest first", () => {
    const groups = familyGroups(pile, ["be"], [], "es");
    const families = groups.flatMap((group) => group.families);
    expect(
      families.every((row) => row.count === belgium(row.id) && row.count > 0),
    ).toBe(true);
    for (const group of groups) {
      const counts = group.families.map((row) => row.count);
      expect(counts).toEqual(counts.toSorted((a, b) => b - a));
    }
    expect(families.some((row) => row.id === "7233")).toBe(true);
    expect(groups.map((group) => group.id)).toEqual(
      pile.catalogues.families.groups
        .map((group) => group.id)
        .filter((id) => groups.some((g) => g.id === id)),
    );
  });

  it("counts every country when none is ticked, and keeps a family the plate names at zero", () => {
    const all = familyGroups(pile, [], [], "es").flatMap(
      (group) => group.families,
    );
    expect(all.length).toBeGreaterThan(
      familyGroups(pile, ["be"], [], "es").flatMap((g) => g.families).length,
    );
    const empty =
      pile.catalogues.families.families.find(
        (family) => belgium(family.id) === 0,
      )?.id ?? "";
    const kept = familyGroups(pile, ["be"], [empty], "es").flatMap(
      (group) => group.families,
    );
    expect(kept.find((row) => row.id === empty)?.count).toBe(0);
  });

  it("lists a family's specialties with offers, the fullest first, in the page's language", () => {
    const specialties = specialtiesOf(pile, "7233", [], "es");
    expect(specialties.length).toBeGreaterThan(0);
    expect(
      specialties.every((row) => row.id.startsWith("7233.") && row.count > 0),
    ).toBe(true);
    const counts = specialties.map((row) => row.count);
    expect(counts).toEqual(counts.toSorted((a, b) => b - a));
  });
});
