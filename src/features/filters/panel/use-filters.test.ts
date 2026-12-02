import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { decodePlate } from "@/shared/plate/codec";
import { normaliseProfile } from "@/shared/plate/profile";
import { testPile } from "../test-pile";
import { useFilters } from "./use-filters";

const pile = testPile();
const specialtyOf7233 =
  pile.catalogues.occupations.occupations.find((o) => o.code.startsWith("7233"))
    ?.code ?? "";

describe("what the panel holds (FR-15, FR-16)", () => {
  it("shows a choice at once, as a code, and marks it pending", () => {
    const { result } = renderHook(() => useFilters(pile, "es"));
    expect(result.current.code).toBe("");
    act(() => result.current.choose({ families: ["7233"], countries: ["be"] }));
    expect(result.current.pending).toBe(true);
    expect(decodePlate(result.current.code, pile.ids)).toMatchObject({
      families: ["7233"],
      countries: ["be"],
    });
  });

  it("drops a family's specialties with it, and never sets a town, a highest degree or deal-breakers", () => {
    const { result } = renderHook(() => useFilters(pile, "es"));
    act(() =>
      result.current.choose({
        families: ["7233", "2144"],
        specialties: [specialtyOf7233],
      }),
    );
    expect(result.current.profile.specialties).toEqual([specialtyOf7233]);
    act(() =>
      result.current.choose((now) => ({
        families: now.families.filter((f) => f !== "7233"),
      })),
    );
    expect(result.current.profile.specialties).toEqual([]);
    act(() =>
      result.current.choose({
        place: { cc: "es", name: "Vigo", lat: 42.24, lon: -8.72, km: 25 },
        highest: "master",
        vetoes: ["sales"],
      }),
    );
    expect(result.current.profile).toMatchObject({
      place: null,
      highest: "none",
      vetoes: [],
    });
  });

  it("turns region ticks into codes, and forgets them when the country is unticked", () => {
    const { result } = renderHook(() => useFilters(pile, "es"));
    act(() => result.current.tickCountry("es", true));
    expect(result.current.areas).toEqual([]);
    act(() => result.current.tickAllAreas("es", false));
    act(() => result.current.tickArea("es", "region", "ES51", true));
    expect(result.current.areas).toEqual(["ES51"]);
    act(() => result.current.tickCountry("es", false));
    act(() => result.current.tickCountry("es", true));
    expect(result.current.areas).toEqual([]);
  });

  it("ticks a found province's country with it alone", () => {
    const { result } = renderHook(() => useFilters(pile, "es"));
    act(() => result.current.pickArea("ES512"));
    expect(result.current.profile.countries).toEqual(["es"]);
    expect(result.current.areas).toEqual(["ES512"]);
  });

  it("is set from an address, its words said back, and emptied by Clear", () => {
    const { result } = renderHook(() => useFilters(pile, "es"));
    act(() =>
      result.current.reset(
        normaliseProfile({
          countries: ["es", "fr"],
          roles: ["naval architect", "mooring"],
        }),
        ["ES51", "DE2"],
      ),
    );
    expect(result.current.pending).toBe(false);
    expect(result.current.areas).toEqual(["ES51"]);
    expect(result.current.rolesText).toBe("naval architect, mooring");
    act(() => result.current.clear());
    expect(result.current.code).toBe("");
    expect(result.current.areas).toEqual([]);
    expect(result.current.pending).toBe(true);
  });
});
