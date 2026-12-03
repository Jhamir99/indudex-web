import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { testPile } from "../test-pile";
import { renderIn } from "../test-render";
import { FilterPanel } from "./filter-panel";
import { useFilters } from "./use-filters";

const pile = testPile();

function Panel() {
  const filters = useFilters(pile, "es");
  return (
    <FilterPanel
      id="filters"
      filters={filters}
      pile={pile}
      locale="es"
      leading={[]}
      onCode={() => "read"}
    />
  );
}

describe("the panel (FR-5)", () => {
  it("holds the code row, Clear and the eleven sections, the places and occupations open", () => {
    renderIn("es", <Panel />);
    expect(
      screen.getByRole("textbox", { name: "Tu código" }),
    ).toBeInTheDocument();
    for (const name of [
      "Lugares",
      "Ocupaciones",
      "Nivel de experiencia",
      "Idiomas",
      "Titulaciones",
      "El título incluye",
      "Fecha de publicación",
      "Modalidad",
      "Contrato",
      "Sueldo mínimo",
      "El título no incluye",
    ])
      expect(
        screen.getByRole("button", { name: new RegExp(`^${name}`) }),
      ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Lugares/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("button", { name: /^Modalidad/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("says what a folded section has set, and Clear empties the code", () => {
    renderIn("es", <Panel />);
    fireEvent.click(screen.getByRole("checkbox", { name: "España" }));
    expect(screen.getByRole("button", { name: /^Lugares/ })).toHaveTextContent(
      "España",
    );
    expect(screen.getByRole("textbox", { name: "Tu código" })).not.toHaveValue(
      "",
    );
    fireEvent.click(screen.getByRole("button", { name: "Borrar" }));
    expect(screen.getByRole("textbox", { name: "Tu código" })).toHaveValue("");
    expect(screen.getByRole("checkbox", { name: "España" })).not.toBeChecked();
  });
});
