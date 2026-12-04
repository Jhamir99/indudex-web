import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderHook, waitFor } from "@testing-library/react";
import { delay, HttpResponse } from "msw";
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
import { forgetFiles } from "./directory-files";
import { useDirectoryData } from "./use-directory-data";

// What the Index reads (spec FR-6), with indudex-api answered from 004's real pile and the directory's real slice.

const pileFolder = join(process.cwd(), "src/features/offer-pile/test-fixtures");
const directoryFolder = join(
  process.cwd(),
  "src/features/directory/test-fixtures",
);
const json = (folder: string, path: string) =>
  JSON.parse(readFileSync(join(folder, path), "utf8"));
const index = json(pileFolder, "index.json");
const VERSION = "20261202T210919Z";

let asked: string[] = [];
let companiesFail = false;
// The directory's answer held back until a test lets it go (the countries' step is then seen for sure).
let letGo: () => void = () => {};
let held: Promise<void> = Promise.resolve();
const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const server = setupServer(
  http.get("/pile", () => HttpResponse.json({ version: VERSION, index })),
  http.get("/pile/{version}/regions.json", () =>
    HttpResponse.json(json(pileFolder, "regions.json")),
  ),
  http.get("/pile/{version}/catalogues/{file}", ({ params }) =>
    HttpResponse.json(json(pileFolder, `catalogues/${params.file}`)),
  ),
  http.get("/pile/{version}/companies.json", async () => {
    asked.push("companies.json");
    await held;
    if (companiesFail)
      return HttpResponse.json({ error: "no-such-file" } as never, {
        status: 404,
      });
    return HttpResponse.json(json(directoryFolder, "companies.json"));
  }),
  http.get("/pile/{version}/companies/{file}", async ({ params }) => {
    asked.push(`companies/${params.file}`);
    await delay(150);
    return params.file === "no.json"
      ? HttpResponse.json(json(directoryFolder, "companies/no.json"))
      : HttpResponse.json({ error: "no-such-file" } as never, { status: 404 });
  }),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
  asked = [];
  companiesFail = false;
  held = Promise.resolve();
  forgetFiles();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const countryName = (cc: string) => cc.toUpperCase();

describe("what the Index reads", () => {
  it("draws the countries first, then the employers, then the registers' companies", async () => {
    held = new Promise((resolve) => {
      letGo = resolve;
    });
    const { result } = renderHook(() => useDirectoryData("es", countryName));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.loaded).toBe(false);
    letGo();
    expect(result.current.countries.map((c) => c.cc)).toContain("es");
    expect(result.current.countries.find((c) => c.cc === "es")?.count).toBe(
      index.counts.by_country.es,
    );
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.companies).toHaveLength(219);
    await waitFor(() =>
      expect(result.current.companies).toHaveLength(219 + 423),
    );
    const registered = result.current.companies.find((c) => c.country === "no");
    expect(registered?.count).toBe(0);
    // Norway, France and Spain list register companies; only Norway's file is in the slice.
    expect(
      asked.filter((path) => path.startsWith("companies/")).toSorted(),
    ).toEqual(["companies/es.json", "companies/fr.json", "companies/no.json"]);
  });

  it("gives a country row the search page's address for it", async () => {
    const { result } = renderHook(() => useDirectoryData("es", countryName));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.hashOf(["es"])).toMatch(/^#p=.+/);
    expect(result.current.hashOf(["qq"])).toBe("");
  });

  it("says a directory that does not come, and reads it again on Try again", async () => {
    companiesFail = true;
    const { result } = renderHook(() => useDirectoryData("es", countryName));
    await waitFor(() =>
      expect(result.current.failed).toMatch(/companies\.json/),
    );
    expect(result.current.loaded).toBe(false);
    companiesFail = false;
    result.current.retry();
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.failed).toBeNull();
    expect(asked.filter((path) => path === "companies.json")).toHaveLength(2);
  });
});
