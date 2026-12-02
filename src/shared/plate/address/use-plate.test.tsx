import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { writePlate } from "./plate-in-address";
import { usePlate } from "./use-plate";

function ShowPlate() {
  return <output>{usePlate()}</output>;
}

afterEach(() => {
  history.replaceState(null, "", window.location.pathname);
});

describe("usePlate", () => {
  it("reads the plate the page opened with", () => {
    history.replaceState(null, "", "#q=naval&p=BgAAAA");

    render(<ShowPlate />);

    expect(screen.getByRole("status")).toHaveTextContent("BgAAAA");
  });

  it("follows the plate as writePlate changes it", () => {
    render(<ShowPlate />);
    expect(screen.getByRole("status")).toHaveTextContent("");

    act(() => writePlate("BuAAAA"));

    expect(screen.getByRole("status")).toHaveTextContent("BuAAAA");
  });

  it("is empty on the server", () => {
    history.replaceState(null, "", "#p=BgAAAA");

    expect(renderToString(<ShowPlate />)).toBe("<output></output>");
  });
});
