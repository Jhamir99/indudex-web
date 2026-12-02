import { setupServer } from "msw/node";
import { HttpResponse } from "msw";
import { createOpenApiHttp } from "openapi-msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { paths } from "@/lib/api/schema";
import { isVersionGone, PileRequestError, pileFiles } from "./pile-files";

const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const VERSION = "20261202T210919Z";
const at = "2026-12-02T21:09:19.127Z";
const about = {
  description: "A test catalogue.",
  sources: [
    { name: "ESCO", url: "https://esco.ec.europa.eu/", licence: "CC BY 4.0" },
  ],
  builtAt: "2026-11-19",
  builtBy: "by hand",
  importedFrom: "test",
};
const index = {
  v: 1 as const,
  generated_at: at,
  crawled_at: at,
  expires_at: at,
  catalogue_v: 1,
  families: {},
  latest: { files: [], n: 0, since: "2026-11-11" },
  sources: {},
  counts: {
    offers: 0,
    optional: 0,
    found: 0,
    by_country: {},
    via: 0,
    sources: 0,
    companies: 0,
    on_map: 0,
    with_pay: 0,
    with_mode: 0,
  },
  status: { ok: true, seconds: 1 },
  words: {
    dir: "words",
    n: 0,
    block: 250,
    buckets: 1024,
    pairs: 256,
    sizes: [],
    countries: [],
    via: 0,
  },
};

describe("the search's requests to indudex-api", () => {
  it("names each file by its version and its name in the folder the index gives", async () => {
    const asked: string[] = [];
    server.use(
      http.get("/pile/{version}/offers/{file}", ({ params }) => {
        asked.push(`${params.version} offers ${params.file}`);
        return HttpResponse.json({ v: 1, shard: "2144-es", offers: [] });
      }),
      http.get("/pile/{version}/words/{file}", ({ params }) => {
        asked.push(`${params.version} words ${params.file}`);
        return HttpResponse.json({ p: "AA==" });
      }),
      http.get("/pile/{version}/catalogues/{file}", ({ params }) => {
        asked.push(`${params.version} catalogues ${params.file}`);
        return HttpResponse.json({ about, vetoes: [] });
      }),
    );
    expect(await pileFiles.offers(VERSION, "offers/2144-es.json")).toEqual({
      v: 1,
      shard: "2144-es",
      offers: [],
    });
    await pileFiles.words(VERSION, "words/c-es.json");
    await pileFiles.catalogue(VERSION, "vetoes");
    expect(asked).toEqual([
      `${VERSION} offers 2144-es.json`,
      `${VERSION} words c-es.json`,
      `${VERSION} catalogues vetoes.json`,
    ]);
  });

  it("reads the current pile", async () => {
    server.use(
      http.get("/pile", () => HttpResponse.json({ version: VERSION, index })),
    );
    expect((await pileFiles.current()).version).toBe(VERSION);
  });

  it("says when the version is gone, when nothing is published, and when the network failed", async () => {
    server.use(
      http.get("/pile/{version}/offers/{file}", () =>
        HttpResponse.json({ error: "no-such-version" }, { status: 404 }),
      ),
      http.get("/pile", () =>
        HttpResponse.json({ error: "not-published" }, { status: 404 }),
      ),
      http.get("/pile/{version}/places.json", () => HttpResponse.error()),
    );
    const gone = await pileFiles
      .offers(VERSION, "offers/2144-es.json")
      .catch((error: unknown) => error);
    expect(isVersionGone(gone)).toBe(true);
    const none = await pileFiles.current().catch((error: unknown) => error);
    expect(none).toMatchObject({ status: 404, code: "not-published" });
    const cut = await pileFiles
      .places(VERSION)
      .catch((error: unknown) => error);
    expect(cut).toBeInstanceOf(PileRequestError);
    expect(cut).toMatchObject({ status: 0, code: null });
  });
});
