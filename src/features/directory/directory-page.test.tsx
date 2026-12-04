import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import type { paths } from "@/lib/api/schema";
import { forgetFiles } from "./data/directory-files";
import { DirectoryPage } from "./directory-page";
import { renderIn } from "./test-render";

// The Index page (spec FR-1 to FR-6), in Spanish, over 004's real pile and the directory's real slice.

const pileFolder = join(process.cwd(), "src/features/offer-pile/test-fixtures");
const directoryFolder = join(
  process.cwd(),
  "src/features/directory/test-fixtures",
);
const json = (folder: string, path: string) =>
  JSON.parse(readFileSync(join(folder, path), "utf8"));
const index = json(pileFolder, "index.json");

const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const server = setupServer(
  http.get("/pile", () =>
    HttpResponse.json({ version: "20261202T210919Z", index }),
  ),
  http.get("/pile/{version}/regions.json", () =>
    HttpResponse.json(json(pileFolder, "regions.json")),
  ),
  http.get("/pile/{version}/catalogues/{file}", ({ params }) =>
    HttpResponse.json(json(pileFolder, `catalogues/${params.file}`)),
  ),
  http.get("/pile/{version}/companies.json", () =>
    HttpResponse.json(json(directoryFolder, "companies.json")),
  ),
  http.get("/pile/{version}/companies/{file}", ({ params }) =>
    params.file === "no.json"
      ? HttpResponse.json(json(directoryFolder, "companies/no.json"))
      : HttpResponse.json({ error: "no-such-file" } as never, { status: 404 }),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => forgetFiles());
afterEach(() => {
  server.resetHandlers();
  window.history.replaceState(null, "", "/es/directory");
});
afterAll(() => server.close());

const go = (hash: string) =>
  act(() => {
    window.history.replaceState(null, "", `/es/directory${hash}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
const status = () => screen.getByRole("status");
const rows = () => within(screen.getByRole("list")).getAllByRole("listitem");

describe("the Index", () => {
  it("lists every country with offers today, a country leading to its search", async () => {
    renderIn("es", <DirectoryPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Índice" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(status()).toHaveTextContent(/^\d+ países$/));
    const spain = screen.getByRole("link", { name: "España" });
    expect(spain.getAttribute("href")).toMatch(/^\/es\/?#p=/);
  });

  it("lists the employers 200 at a time, the fullest first, and the registers' companies with 0", async () => {
    go("#companies");
    renderIn("es", <DirectoryPage />);
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        /^642 empresas · 219 con ofertas hoy$/,
      ),
    );
    expect(rows()).toHaveLength(200);
    fireEvent.click(
      screen.getByRole("button", { name: "Ver más (quedan 442)" }),
    );
    expect(rows()).toHaveLength(400);
  });

  it("orders A to Z", async () => {
    go("#companies");
    renderIn("es", <DirectoryPage />);
    await waitFor(() => expect(status()).toHaveTextContent(/642 empresas/));
    fireEvent.click(screen.getByRole("button", { name: "De la A a la Z" }));
    const names = rows()
      .slice(0, 5)
      .map(
        (row) =>
          within(row).getByRole("button").querySelector("span span")
            ?.textContent ?? "",
      );
    expect(names).toEqual(
      [...names].sort((a, b) =>
        a.localeCompare(b, "es", { sensitivity: "base", numeric: true }),
      ),
    );
  });

  it("narrows to a country named in the search box, and says when nothing matches", async () => {
    renderIn("es", <DirectoryPage />);
    await waitFor(() => expect(status()).toHaveTextContent(/países/));
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar" }), {
      target: { value: "Noruega" },
    });
    await waitFor(() =>
      expect(status()).toHaveTextContent(/empresas en Noruega/),
    );
    expect(window.location.hash).toBe("#companies");
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar" }), {
      target: { value: "zzqxwv" },
    });
    await waitFor(() =>
      expect(status()).toHaveTextContent(
        "Ninguna empresa coincide con «zzqxwv»",
      ),
    );
  });

  it("counts the employers of the places ticked, and keeps them in the address", async () => {
    go("#companies/no");
    renderIn("es", <DirectoryPage />);
    await waitFor(() =>
      expect(status()).toHaveTextContent(/empresas en Noruega/),
    );
    fireEvent.click(screen.getByRole("button", { name: /Lugares/ }));
    const norway = screen.getByRole("checkbox", { name: "Noruega" });
    expect(norway).toBeChecked();
    fireEvent.click(norway);
    expect(window.location.hash).toBe("#companies");
  });
});
