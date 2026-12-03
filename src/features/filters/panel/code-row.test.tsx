import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decodePlate, encodePlate } from "@/shared/plate/codec";
import legacyPlates from "@/shared/plate/test-fixtures/legacy-plates.json";
import { plateFromPasted } from "@/shared/plate/address/pasted-plate";
import { testPile } from "../test-pile";
import { renderIn } from "../test-render";
import { type CodeAnswer, CodeRow } from "./code-row";

const pile = testPile();
const plain = legacyPlates.made.find(
  (made) =>
    made.plate &&
    !(made.profile as { place?: unknown }).place &&
    Object.keys(made.profile).length > 0,
);

// The code row over a code of its own: what a committed code reads as is shown where the test reads it.
function Row({ start = "" }: { start?: string }) {
  const [code, setCode] = useState(start);
  const onCode = (typed: string): CodeAnswer => {
    if (!typed) {
      setCode("");
      return "cleared";
    }
    const plate = plateFromPasted(typed);
    if (!plate) return "unreadable";
    try {
      setCode(encodePlate(decodePlate(plate, pile.ids), pile.ids));
      return "read";
    } catch {
      return "unreadable";
    }
  };
  return (
    <>
      <CodeRow code={code} onCode={onCode} />
      <span data-testid="code">{code}</span>
    </>
  );
}
const box = () => screen.getByRole("textbox", { name: "Tu código" });

afterEach(() => vi.restoreAllMocks());

describe("the code row (FR-14)", () => {
  it("shows the code, and copies it, saying so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderIn("es", <Row start={plain?.plate} />);
    expect(box()).toHaveValue(plain?.plate);
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Copiar el código" })),
    );
    expect(writeText).toHaveBeenCalledWith(plain?.plate);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Copiado en el portapapeles",
    );
  });

  it("selects the code when the browser will not copy", async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    renderIn("es", <Row start={plain?.plate} />);
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Copiar el código" })),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "No se pudo copiar; el código queda seleccionado",
    );
  });

  it("reads a legacy plate pasted over it, with #p= in front too", () => {
    renderIn("es", <Row />);
    fireEvent.change(box(), { target: { value: `#p=${plain?.plate}` } });
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(
      decodePlate(screen.getByTestId("code").textContent ?? "", pile.ids),
    ).toEqual(decodePlate(plain?.plate ?? "", pile.ids));
  });

  it("says a broken code changes nothing, and clears the filters when emptied", () => {
    renderIn("es", <Row start={plain?.plate} />);
    const broken = `${plain?.plate.slice(0, -2)}zz`;
    fireEvent.change(box(), { target: { value: broken } });
    fireEvent.blur(box());
    expect(screen.getByRole("status")).toHaveTextContent(
      "Ese código no se puede leer",
    );
    expect(screen.getByTestId("code").textContent).toBe(plain?.plate);
    fireEvent.change(box(), { target: { value: "" } });
    fireEvent.blur(box());
    expect(screen.getByTestId("code").textContent).toBe("");
  });
});
