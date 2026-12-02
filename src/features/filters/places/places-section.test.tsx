import { act, fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testPile } from "../test-pile";
import { renderIn } from "../test-render";
import { useFilters } from "../panel/use-filters";
import { PlacesSection } from "./places-section";

const pile = testPile();
// The panel's state, shown where the test reads it.
function Places({ leading = [] }: { leading?: string[] }) {
  const filters = useFilters(pile, "es");
  return (
    <>
      <PlacesSection
        filters={filters}
        pile={pile}
        locale="es"
        leading={leading}
      />
      <output data-testid="state">
        {JSON.stringify({
          countries: filters.profile.countries,
          remote: filters.profile.remote,
          areas: filters.areas,
        })}
      </output>
    </>
  );
}
const state = () =>
  JSON.parse(screen.getByTestId("state").textContent ?? "{}") as {
    countries: string[];
    remote: boolean;
    areas: string[];
  };
const tick = (name: string) =>
  fireEvent.click(screen.getByRole("checkbox", { name }));

describe("the places section (FR-6)", () => {
  it("lists the countries with offers by name, the ticked ones when it opened first", () => {
    renderIn("es", <Places leading={["fr"]} />);
    const names = within(screen.getByRole("group", { name: "Lugares" }))
      .getAllByRole("checkbox")
      .map((box) => box.getAttribute("aria-labelledby"))
      .map((id) => document.getElementById(id ?? "")?.textContent);
    expect(names[0]).toBe("Francia");
    expect(names).toContain("España");
    expect(names).toContain("Alemania");
    expect(names).not.toContain("xx");
  });

  it("ticks a country and Remote into the plate, and narrows a country to a region", () => {
    renderIn("es", <Places />);
    tick("España");
    tick("Remoto");
    expect(state()).toMatchObject({ countries: ["es"], remote: true });
    fireEvent.click(screen.getByRole("button", { name: "Regiones de España" }));
    tick("Todas");
    tick("Cataluña");
    expect(state().areas).toEqual(["ES51"]);
    tick("España");
    expect(state().countries).toEqual([]);
    expect(state().areas).toEqual([]);
  });

  it("finds a province by a word's start and ticks its country with it alone", () => {
    renderIn("es", <Places />);
    fireEvent.change(
      screen.getByRole("searchbox", {
        name: "Buscar países, comunidades y provincias",
      }),
      {
        target: { value: "giro" },
      },
    );
    act(() => fireEvent.click(screen.getByRole("button", { name: /^Girona/ })));
    expect(state().countries).toEqual(["es"]);
    expect(state().areas).toEqual(["ES512"]);
  });

  it("says when nothing matches", () => {
    renderIn("es", <Places />);
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "zzzz" },
    });
    expect(screen.getByText("Sin coincidencias")).toBeInTheDocument();
  });
});
