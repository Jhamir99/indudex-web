import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HowItWorks } from "./how-it-works";
import { renderIn } from "./test-render";

// How it works (spec FR-3, FR-5).

describe("How it works", () => {
  it("lists three numbered steps under its heading, in Spanish", () => {
    renderIn("es", <HowItWorks />);
    const section = screen.getByRole("region", { name: "Cómo funciona" });
    const steps = within(section).getAllByRole("listitem");
    expect(within(section).getByRole("list").tagName).toBe("OL");
    expect(
      steps.map((step) => within(step).getByRole("heading").textContent),
    ).toEqual([
      "1Filtra en tu dispositivo",
      "2Guarda tu código",
      "3Inscríbete en la fuente",
    ]);
    // The number beside each name is for the eyes: the list numbers the steps for screen readers.
    for (const name of [
      "Filtra en tu dispositivo",
      "Guarda tu código",
      "Inscríbete en la fuente",
    ])
      expect(within(section).getByRole("heading", { name })).toBeVisible();
    expect(steps[0]).toHaveTextContent(
      "Tu CV y tus filtros no se envían a ningún sitio.",
    );
  });

  it("hides its drawings from screen readers", () => {
    renderIn("ca", <HowItWorks />);
    const section = screen.getByRole("region", { name: "Com funciona" });
    for (const svg of section.querySelectorAll("svg"))
      expect(svg.closest("[aria-hidden='true']")).not.toBeNull();
    expect(section).toHaveTextContent("Desa el teu codi");
  });
});
