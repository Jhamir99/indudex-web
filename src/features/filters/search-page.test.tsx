import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { paths } from "@/lib/api/schema";
import { encodePlate } from "@/shared/plate/codec";
import { SearchPage } from "./search-page";
import { testPile } from "./test-pile";
import { renderIn } from "./test-render";

// The page over indudex-api mocked with 004's real fixtures (read from disk: another feature's files).
const folder = join(import.meta.dirname, "../offer-pile/test-fixtures");
const json = (path: string) =>
  JSON.parse(readFileSync(join(folder, path), "utf8"));
const pile = testPile();
const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const handlers = [
  http.get("/pile", () =>
    HttpResponse.json({ version: pile.version, index: pile.index }),
  ),
  http.get("/pile/{version}/catalogues/{file}", ({ params }) =>
    HttpResponse.json(json(`catalogues/${params.file}`)),
  ),
  http.get("/pile/{version}/regions.json", () =>
    HttpResponse.json(json("regions.json")),
  ),
  http.get("/pile/{version}/places.json", () =>
    HttpResponse.json(json("places.json")),
  ),
  http.get("/pile/{version}/offers/{file}", ({ params }) =>
    HttpResponse.json(
      params.file === "7233-be-1.json" || params.file === "latest.json"
        ? json(`offers/${params.file}`)
        : { v: 1, shard: params.file, offers: [] },
    ),
  ),
];
const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers(...handlers);
  window.history.replaceState(null, "", "/es");
});
afterAll(() => server.close());

const go = (hash: string) =>
  act(() => {
    window.history.replaceState(null, "", `/es${hash}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
const plate = encodePlate({ families: ["7233"], countries: ["be"] }, pile.ids);

describe("the search page (FR-1, FR-16)", () => {
  it("shows the bar and the Filters button, and nothing searched while nothing is asked", async () => {
    renderIn("es", <SearchPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Buscador de empleo técnico en Europa",
    );
    expect(
      screen.getByRole("searchbox", {
        name: "Puesto, empresa, ciudad o pega tu código",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filtros" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("says how many offers match a search, and sets the panel from the address", async () => {
    renderIn("es", <SearchPage />);
    go(`#p=${plate}&q=técnico`);
    await waitFor(
      () => expect(screen.getByText(/encaja|encajan/)).toBeInTheDocument(),
      { timeout: 5000 },
    );
    expect(screen.getByRole("searchbox", { name: /Puesto/ })).toHaveValue(
      "técnico",
    );
    expect(
      screen.getByRole("button", { name: "Filtros · 2" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filtros · 2" }));
    expect(screen.getByRole("checkbox", { name: "Bélgica" })).toBeChecked();
  });

  it("lists the search's offers under the count, with when they were updated", async () => {
    renderIn("es", <SearchPage />);
    go(`#p=${plate}`);
    await waitFor(
      () =>
        expect(
          screen.getAllByRole("heading", { level: 3 }).length,
        ).toBeGreaterThan(0),
      {
        timeout: 5000,
      },
    );
    expect(screen.getByText(/Ofertas actualizadas/)).toBeInTheDocument();
  });

  it("says when the pile is not published, and offers Try again on an error", async () => {
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ error: "not-published" }, { status: 404 }),
      ),
    );
    const first = renderIn("es", <SearchPage />);
    go("#q=plc");
    await waitFor(() =>
      expect(
        screen.getByText(/La lista aún no está publicada/),
      ).toBeInTheDocument(),
    );
    first.unmount();
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ error: "dataset-unavailable" }, { status: 503 }),
      ),
    );
    renderIn("es", <SearchPage />);
    go("#q=plc2");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Reintentar" }),
      ).toBeInTheDocument(),
    );
  });

  it("adds one history entry per Search, and asks for the newest with nothing set", async () => {
    renderIn("es", <SearchPage />);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Filtros" }),
      ).toBeInTheDocument(),
    );
    const before = window.history.length;
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(window.location.hash).toBe("#all=1");
    expect(window.history.length).toBe(before + 1);
  });

  it("loads a plate pasted in the bar", async () => {
    renderIn("es", <SearchPage />);
    go("#q=x");
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: /Puesto/ })).toHaveValue(
        "x",
      ),
    );
    fireEvent.change(screen.getByRole("searchbox", { name: /Puesto/ }), {
      target: { value: `#p=${plate}` },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    expect(window.location.hash).toBe(`#p=${plate}`);
    await waitFor(() =>
      expect(screen.getByRole("searchbox", { name: /Puesto/ })).toHaveValue(""),
    );
  });
});

describe("the first page, with nothing asked (008 FR-1 to FR-4)", () => {
  const how = () => screen.queryByRole("region", { name: "Cómo funciona" });

  it("shows the count, How it works and, once the pile is in, when the offers were updated", async () => {
    renderIn("es", <SearchPage />);
    // Before the pile: the address alone says nothing is asked.
    expect(how()).toBeInTheDocument();
    expect(screen.getByText(/ofertas publicadas/)).toBeInTheDocument();
    // The figures land in about a second and a half (roll.ts).
    await waitFor(
      () => expect(screen.getByText(/^464\.837$/)).toBeInTheDocument(),
      { timeout: 4000 },
    );
    expect(screen.getByText(/Ofertas actualizadas/)).toBeInTheDocument();
  });

  it("gives way to a search's results, and comes back when nothing is asked again", async () => {
    renderIn("es", <SearchPage />);
    await waitFor(() =>
      expect(screen.getByText(/Ofertas actualizadas/)).toBeInTheDocument(),
    );
    go(`#p=${plate}`);
    await waitFor(() => expect(how()).toBeNull(), { timeout: 5000 });
    expect(screen.queryByText(/ofertas publicadas/)).toBeNull();
    go("");
    await waitFor(() => expect(how()).toBeInTheDocument(), { timeout: 5000 });
  });

  it("puts How it works away while the Filters panel is open", async () => {
    renderIn("es", <SearchPage />);
    await waitFor(() =>
      expect(screen.getByText(/Ofertas actualizadas/)).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    expect(how()).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Filtros" }));
    expect(how()).toBeInTheDocument();
  });
});
