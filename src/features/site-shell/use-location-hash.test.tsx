import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { useLocationHash } from "./use-location-hash";

function ShowHash() {
  return <output>{useLocationHash()}</output>;
}

// Sets the hash as a link or the address bar would, which fires `hashchange`.
async function goToHash(hash: string) {
  await act(async () => {
    window.location.hash = hash;
    await new Promise((resolve) =>
      window.addEventListener("hashchange", resolve, { once: true }),
    );
  });
}

afterEach(() => {
  history.replaceState(null, "", window.location.pathname);
});

describe("useLocationHash", () => {
  it("reads the hash the page opened with", () => {
    history.replaceState(null, "", "#abc");

    render(<ShowHash />);

    expect(screen.getByRole("status")).toHaveTextContent("#abc");
  });

  it("follows the hash as it changes", async () => {
    render(<ShowHash />);
    expect(screen.getByRole("status")).toHaveTextContent("");

    await goToHash("#xyz");

    expect(screen.getByRole("status")).toHaveTextContent("#xyz");
  });

  it("is empty on the server", () => {
    history.replaceState(null, "", "#abc");

    expect(renderToString(<ShowHash />)).toBe("<output></output>");
  });
});
