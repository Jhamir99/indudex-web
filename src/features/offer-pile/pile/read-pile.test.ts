import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { paths } from "@/lib/api/schema";
import plateFixture from "@/shared/plate/test-fixtures/catalogue-ids.json";
import {
  FIXTURE_VERSION,
  fixtureCatalogue,
  fixtureIndex,
  fixtureRegions,
} from "../test-fixtures";
import { CATALOGUE_NAMES, PileRequestError } from "./pile-files";
import { isNotPublished, readPile } from "./read-pile";

const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const asked: string[] = [];
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  asked.length = 0;
});
afterAll(() => server.close());

const servePile = () =>
  server.use(
    http.get("/pile", () => {
      asked.push("/pile");
      return HttpResponse.json({
        version: FIXTURE_VERSION,
        index: fixtureIndex(),
      });
    }),
    http.get("/pile/{version}/regions.json", ({ params }) => {
      asked.push(`${params.version}/regions.json`);
      return HttpResponse.json(fixtureRegions());
    }),
    http.get("/pile/{version}/catalogues/{file}", ({ params }) => {
      asked.push(`${params.version}/${params.file}`);
      const name = params.file.replace(
        /\.json$/,
        "",
      ) as (typeof CATALOGUE_NAMES)[number];
      return HttpResponse.json(fixtureCatalogue(name));
    }),
  );

describe("the current pile (FR-1)", () => {
  it("reads the index and the seven catalogues of its version, once each", async () => {
    servePile();
    const pile = await readPile();
    expect(pile.version).toBe(FIXTURE_VERSION);
    expect(pile.index.counts.offers).toBe(464_837);
    expect(asked.toSorted()).toEqual(
      [
        "/pile",
        `${FIXTURE_VERSION}/regions.json`,
        ...CATALOGUE_NAMES.map((name) => `${FIXTURE_VERSION}/${name}.json`),
      ].toSorted(),
    );
  });

  it("builds the plate's catalogue ids in the processor's order", async () => {
    servePile();
    const { ids } = await readPile();
    expect(ids).toEqual(plateFixture.ids);
  });

  it("tells nothing published yet from an error", async () => {
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ error: "not-published" }, { status: 404 }),
      ),
    );
    const none = await readPile().catch((error: unknown) => error);
    expect(isNotPublished(none)).toBe(true);
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ error: "dataset-unavailable" }, { status: 503 }),
      ),
    );
    const down = await readPile().catch((error: unknown) => error);
    expect(down).toBeInstanceOf(PileRequestError);
    expect(isNotPublished(down)).toBe(false);
  });

  it("reads the regions in use, and goes on with none when they fail", async () => {
    servePile();
    expect((await readPile()).regions).toEqual(fixtureRegions());
    server.use(
      http.get("/pile/{version}/regions.json", () =>
        HttpResponse.json({ error: "no-such-file" }, { status: 404 }),
      ),
    );
    expect((await readPile()).regions).toEqual({
      v: 1,
      regions: {},
      provinces: {},
    });
  });
});
