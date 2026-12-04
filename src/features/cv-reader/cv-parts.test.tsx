import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CvButton } from "./cv-button";
import { CvDrop } from "./cv-drop";
import { CvLine } from "./cv-line";
import { renderIn } from "./test-render";
import { testPile } from "./test-pile";
import type { CvReader, CvState } from "./use-cv-reader";

// The page's parts of the reader (spec FR-1, FR-2, FR-10), over a stand-in reading.

const pile = testPile();
const readerWith = (
  state: CvState = { status: "idle" },
  more: Partial<CvReader> = {},
): CvReader => ({
  state,
  read: vi.fn(async () => {}),
  canUndo: false,
  undo: vi.fn(),
  ready: true,
  ...more,
});
const file = (name: string) => new File(["text"], name, { type: "text/plain" });

describe("Read my CV (spec FR-1)", () => {
  it("is disabled until the search's offers and catalogues are in", () => {
    renderIn(
      "es",
      <CvButton reader={readerWith(undefined, { ready: false })} />,
    );
    expect(screen.getByLabelText("Leer mi CV")).toBeDisabled();
  });

  it("reads the file chosen, and empties the picker for the next one", () => {
    const reader = readerWith();
    renderIn("es", <CvButton reader={reader} />);
    const input = screen.getByLabelText<HTMLInputElement>("Leer mi CV");
    expect(input.accept).toContain(".pdf");
    const chosen = file("cv.txt");
    fireEvent.change(input, { target: { files: [chosen] } });
    expect(reader.read).toHaveBeenCalledWith(chosen);
    expect(input.value).toBe("");
  });
});

describe("a CV dropped on the page (spec FR-2)", () => {
  const drag = (type: "dragEnter" | "dragLeave" | "drop", files: File[] = []) =>
    act(() => {
      fireEvent[type](window, {
        dataTransfer: { types: ["Files"], files },
      });
    });

  it("shows the hint while a file is over the page, and hides it when the drag leaves", () => {
    renderIn("es", <CvDrop reader={readerWith()} />);
    expect(screen.queryByTestId("cv-drop")).toBeNull();
    drag("dragEnter");
    expect(screen.getByTestId("cv-drop")).toHaveTextContent(
      "Suelta tu CV para leerlo en este dispositivo",
    );
    drag("dragLeave");
    expect(screen.queryByTestId("cv-drop")).toBeNull();
  });

  it("reads the first of the files dropped", () => {
    const reader = readerWith();
    renderIn("es", <CvDrop reader={reader} />);
    const first = file("a.txt");
    drag("dragEnter");
    drag("drop", [first, file("b.txt")]);
    expect(reader.read).toHaveBeenCalledTimes(1);
    expect(reader.read).toHaveBeenCalledWith(first);
    expect(screen.queryByTestId("cv-drop")).toBeNull();
  });

  it("leaves a drag that carries no file alone", () => {
    renderIn("es", <CvDrop reader={readerWith()} />);
    act(() => {
      fireEvent.dragEnter(window, { dataTransfer: { types: ["text/plain"] } });
    });
    expect(screen.queryByTestId("cv-drop")).toBeNull();
  });
});

describe("the line (spec FR-10)", () => {
  it("says what the reading did, with Undo while it applies", () => {
    const reader = readerWith({ status: "undone" }, { canUndo: true });
    renderIn("es", <CvLine reader={reader} pile={pile} />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Se han quitado las marcas de tu CV.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(reader.undo).toHaveBeenCalled();
  });

  it("offers no Undo when it no longer applies", () => {
    renderIn(
      "es",
      <CvLine reader={readerWith({ status: "none" })} pile={pile} />,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
