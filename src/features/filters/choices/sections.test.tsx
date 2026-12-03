import { fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import type { Profile } from "@/shared/plate/profile";
import { labelOf, languageName } from "@/shared/labels";
import { type Filters, useFilters } from "../panel/use-filters";
import { testPile } from "../test-pile";
import { renderIn } from "../test-render";
import { ExperienceSection } from "./experience-section";
import {
  ContractSection,
  ModeSection,
  PaySection,
  PostedSection,
  payOf,
} from "./more-sections";
import { TickListSection } from "./tick-list-section";
import { WordsBox, wordsIn } from "./words-box";

const pile = testPile();

// A section with the panel's state, the profile shown where the test reads it.
function WithFilters({
  children,
}: {
  children: (filters: Filters) => ReactNode;
}) {
  const filters = useFilters(pile, "es");
  return (
    <>
      {children(filters)}
      <output data-testid="state">{JSON.stringify(filters.profile)}</output>
      <output data-testid="text">{filters.rolesText}</output>
    </>
  );
}
const profile = () =>
  JSON.parse(screen.getByTestId("state").textContent ?? "{}") as Profile;
const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("the other sections (FR-8 to FR-13)", () => {
  it("sets the level and the years cap", () => {
    renderIn(
      "es",
      <WithFilters>
        {(f) => <ExperienceSection filters={f} pile={pile} locale="es" />}
      </WithFilters>,
    );
    press("Sénior");
    press("5 años");
    expect(profile()).toMatchObject({ level: "senior", maxYears: 5 });
    press("cualquier experiencia");
    expect(profile().maxYears).toBeNull();
  });

  it("ticks languages and degrees", () => {
    const degrees = pile.catalogues.degrees.degrees.map((d) => ({
      id: d.id,
      name: labelOf(d, "es"),
    }));
    const languages = pile.catalogues.languages.languages.map((l) => ({
      id: l.code,
      name: languageName(l.code, "es"),
    }));
    renderIn(
      "es",
      <WithFilters>
        {(f) => (
          <>
            <TickListSection
              label="Idiomas"
              entries={languages}
              chosen={f.profile.languages}
              onChange={(languages) => f.choose({ languages })}
            />
            <TickListSection
              label="Titulaciones"
              entries={degrees}
              chosen={f.profile.degrees}
              onChange={(degrees) => f.choose({ degrees })}
            />
          </>
        )}
      </WithFilters>,
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "alemán" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Mecánica" }));
    expect(profile()).toMatchObject({
      languages: ["de"],
      degrees: ["mechanical"],
    });
  });

  it("takes the title's words when the box is left, keeping them as typed", () => {
    expect(wordsIn(" naval architect,mooring ,, ")).toEqual([
      "naval architect",
      "mooring",
    ]);
    renderIn(
      "es",
      <WithFilters>
        {(f) => (
          <WordsBox
            label="El título incluye"
            text={f.rolesText}
            onText={f.setRolesText}
            onWords={(roles) => f.choose({ roles })}
          />
        )}
      </WithFilters>,
    );
    const box = screen.getByRole("textbox", { name: "El título incluye" });
    const nine = Array.from({ length: 9 }, (_, i) => `word${i + 1}`).join(", ");
    fireEvent.change(box, { target: { value: nine } });
    fireEvent.blur(box);
    expect(profile().roles).toHaveLength(8);
    expect(screen.getByTestId("text").textContent).toBe(nine);
    fireEvent.change(box, { target: { value: "naval architect, mooring" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(profile().roles).toEqual(["naval architect", "mooring"]);
  });

  it("sets the posting window, the work modes and hides temporary contracts", () => {
    renderIn(
      "es",
      <WithFilters>
        {(f) => (
          <>
            <PostedSection filters={f} />
            <ModeSection filters={f} />
            <ContractSection filters={f} />
          </>
        )}
      </WithFilters>,
    );
    press("Últimos 7 días");
    press("Híbrido");
    press("Remoto");
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Ocultar temporales" }),
    );
    expect(profile()).toMatchObject({
      posted: 7,
      modes: ["hybrid", "remote"],
      noTemp: true,
    });
    press("Híbrido");
    expect(profile().modes).toEqual(["remote"]);
  });

  it("takes the minimum pay in thousands, kept at 999, and pay stated", () => {
    expect([
      payOf("45"),
      payOf("1200"),
      payOf("-3"),
      payOf("abc"),
      payOf("45.7"),
    ]).toEqual([45, 999, 0, 0, 45]);
    renderIn(
      "es",
      <WithFilters>{(f) => <PaySection filters={f} />}</WithFilters>,
    );
    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Sueldo mínimo" }),
      { target: { value: "45" } },
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Sueldo indicado" }));
    expect(profile()).toMatchObject({ minPay: 45, payStated: true });
    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Sueldo mínimo" }),
      { target: { value: "1200" } },
    );
    expect(profile().minPay).toBe(999);
  });
});
