import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OfferCount } from "./offer-count";
import { renderIn } from "./test-render";

// The first page's count (spec FR-2), in Spanish.

describe("the offer count", () => {
  it("turns while the pile loads, saying what it counts", () => {
    renderIn("es", <OfferCount offers={null} />);
    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /ofertas publicadas$/,
    );
    expect(
      screen.getByRole("paragraph").querySelector("[aria-busy]"),
    ).not.toBeNull();
  });

  it("lands on the number, grouped as Spanish writes it", async () => {
    renderIn("es", <OfferCount offers={464837} />);
    await waitFor(() =>
      expect(screen.getByRole("paragraph")).toHaveTextContent(
        "464.837 ofertas publicadas",
      ),
    );
  });

  it("says nothing when the pile failed", () => {
    renderIn("es", <OfferCount offers={null} failed />);
    expect(screen.getByRole("paragraph").textContent).toBe("");
  });
});
