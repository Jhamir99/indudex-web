import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { labelOf } from "@/shared/labels";
import { useFilters } from "../panel/use-filters";
import { testPile } from "../test-pile";
import { renderIn } from "../test-render";
import { OccupationsSection } from "./occupations-section";

const pile = testPile();
const name = (id: string) =>
  labelOf(
    pile.catalogues.families.families.find((family) => family.id === id) ?? {
      label: id,
    },
    "es",
  );

function Occupations() {
  const filters = useFilters(pile, "es");
  return (
    <>
      <OccupationsSection filters={filters} pile={pile} locale="es" />
      <output data-testid="state">
        {JSON.stringify({
          families: filters.profile.families,
          specialties: filters.profile.specialties,
        })}
      </output>
    </>
  );
}
const state = () =>
  JSON.parse(screen.getByTestId("state").textContent ?? "{}") as {
    families: string[];
    specialties: string[];
  };

describe("the occupations section (FR-7)", () => {
  it("ticks a family, shows its specialties, and drops them when the family is unticked", () => {
    renderIn("es", <Occupations />);
    fireEvent.click(screen.getByRole("checkbox", { name: name("7233") }));
    expect(state().families).toEqual(["7233"]);
    const specialties = screen.getByRole("group", { name: name("7233") });
    const first = specialties.querySelector('[role="checkbox"]');
    if (!first) throw new Error("no specialty listed");
    fireEvent.click(first);
    expect(state().specialties).toHaveLength(1);
    fireEvent.click(screen.getByRole("checkbox", { name: name("7233") }));
    expect(state()).toEqual({ families: [], specialties: [] });
  });

  it("narrows the rows by name, and says when nothing matches", () => {
    renderIn("es", <Occupations />);
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Buscar ocupaciones" }),
      { target: { value: "industri" } },
    );
    const shown = screen
      .getAllByRole("checkbox")
      .map(
        (box) =>
          document.getElementById(box.getAttribute("aria-labelledby") ?? "")
            ?.textContent ?? "",
      );
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.every((text) => /industri/i.test(text))).toBe(true);
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "zzzz" },
    });
    expect(screen.getByText("Sin coincidencias")).toBeInTheDocument();
  });
});
