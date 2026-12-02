import { readFileSync } from "node:fs";
import { join } from "node:path";
import { delay, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { paths } from "@/lib/api/schema";
import { encodePlate } from "@/shared/plate/codec";
import catalogueIds from "@/shared/plate/test-fixtures/catalogue-ids.json";
import legacyPlates from "@/shared/plate/test-fixtures/legacy-plates.json";
import type { ProfileInput } from "@/shared/plate/profile";
import { isExpired } from "../words/words";
import type { CATALOGUE_NAMES, PileIndex } from "../pile/pile-files";
import {
  FIXTURE_VERSION,
  fixtureCatalogue,
  fixtureIndex,
  fixtureRegions,
  fixtureOffers,
} from "../test-fixtures";
import {
  createOfferSearch,
  OFFERS_PER_PAGE,
  type SearchState,
} from "./run-search";

const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const ids = catalogueIds.ids;
const NOW = Date.parse("2026-12-02T12:00:00Z");
const plateOf = (input: ProfileInput) => encodePlate(input, ids);
const belgium = fixtureOffers("7233-be-1.json");

type Asked = string[];
// The real pile of the fixtures behind indudex-api: the index, the catalogues, and the parts of family 7233 in
// Belgium (the first part real, the others empty).
function servePile({
  version = FIXTURE_VERSION,
  index = fixtureIndex(),
  asked = [] as Asked,
} = {}) {
  server.use(
    http.get("/pile", () => HttpResponse.json({ version, index })),
    http.get("/pile/{version}/regions.json", () =>
      HttpResponse.json(fixtureRegions()),
    ),
    http.get("/pile/{version}/catalogues/{file}", ({ params }) =>
      HttpResponse.json(
        fixtureCatalogue(
          params.file.replace(
            /\.json$/,
            "",
          ) as (typeof CATALOGUE_NAMES)[number],
        ),
      ),
    ),
    http.get("/pile/{version}/offers/{file}", async ({ params }) => {
      asked.push(`${params.version}/${params.file}`);
      if (params.file === "7233-be-1.json") return HttpResponse.json(belgium);
      return HttpResponse.json({ v: 1, shard: params.file, offers: [] });
    }),
  );
  return asked;
}

function searchWith(
  options: { now?: () => number; writeHash?: (hash: string) => void } = {},
) {
  const search = createOfferSearch({ now: () => NOW, ...options });
  const states: SearchState[] = [];
  search.subscribe(() => states.push(search.getState()));
  return { search, states };
}

describe("the search's states (FR-1 to FR-4, FR-16)", () => {
  it("says when nothing is published yet, and when the API failed", async () => {
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ error: "not-published" }, { status: 404 }),
      ),
    );
    const none = searchWith();
    await none.search.run("#q=plc");
    expect(none.search.getState()).toEqual({ status: "not-published" });
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ error: "dataset-unavailable" }, { status: 503 }),
      ),
    );
    const down = searchWith();
    await down.search.run("#q=plc");
    expect(down.search.getState().status).toBe("error");
  });

  it("does not search when nothing is asked, and refuses an unreadable plate", async () => {
    const asked = servePile();
    const { search } = searchWith();
    await search.run("");
    expect(search.getState()).toEqual({ status: "nothing-asked" });
    await search.run("#p=BgAAAAAAzzzz");
    expect(search.getState()).toEqual({ status: "unreadable-plate" });
    expect(asked).toEqual([]);
  });

  it("moves an older plate's town into the words and writes the address, without searching", async () => {
    const asked = servePile();
    const writeHash = vi.fn();
    const { search } = searchWith({ writeHash });
    const made = legacyPlates.made.find(
      (plate) => (plate.profile as { place?: unknown }).place,
    );
    await search.run(`#p=${made?.plate}`);
    expect(writeHash).toHaveBeenCalledOnce();
    expect(writeHash.mock.calls[0]?.[0]).toMatch(/q=/);
    expect(asked).toEqual([]);
  });
});

describe("a search over the pile's parts (FR-5, FR-6, FR-7, FR-10, FR-11)", () => {
  const hash = `#p=${plateOf({ families: ["7233"], countries: ["be"] })}`;

  it("downloads only the family's parts in the country, keeps the live offers, in order", async () => {
    const asked = servePile();
    const { search } = searchWith();
    await search.run(hash);
    const state = search.getState();
    if (state.status !== "done") throw new Error(state.status);
    expect(asked.toSorted()).toEqual(
      (fixtureIndex().families["7233"]?.countries.be?.files ?? [])
        .map((file) => `${FIXTURE_VERSION}/${file.slice(7)}`)
        .toSorted(),
    );
    const alive = belgium.offers.filter(
      (offer) => !isExpired(offer, "2026-12-02"),
    );
    expect(state.result.judged).toBe(alive.length);
    expect(
      state.result.offers.length +
        Object.values(state.result.stages).reduce((a, b) => a + b, 0),
    ).toBe(alive.length);
    expect(
      state.result.offers.every(
        (offer) => offer.f.includes("7233") && offer.cc === "be",
      ),
    ).toBe(true);
    expect(
      state.result.offers.some((offer) => isExpired(offer, "2026-12-02")),
    ).toBe(false);
    expect(state.result.failed).toEqual([]);
    expect(state.result.newestOnly).toBe(false);
    const days = state.result.offers.map((offer) => offer.d);
    expect(days).toEqual(days.toSorted().reverse());
  });

  it("does not download the same search again", async () => {
    const asked = servePile();
    const { search } = searchWith();
    await search.run(hash);
    const first = asked.length;
    await search.run(`${hash}&q=`);
    expect(asked).toHaveLength(first);
  });

  it("downloads the newest offers when nothing narrows the search", async () => {
    const asked = servePile();
    const { search } = searchWith();
    await search.run("#all");
    const state = search.getState();
    if (state.status !== "done") throw new Error(state.status);
    expect(state.result.newestOnly).toBe(true);
    expect(asked.every((file) => /latest/.test(file))).toBe(true);
  });

  it("shows a first look no more often than every 0.8 s while parts are coming", async () => {
    servePile();
    let clock = NOW;
    const steady = searchWith({ now: () => clock });
    await steady.search.run(hash);
    // Each first look is a new result; the progress states in between keep showing the last one.
    const looks = (states: SearchState[]) =>
      new Set(
        states.flatMap((state) =>
          state.status === "searching" && state.result ? [state.result] : [],
        ),
      ).size;
    const steadyLooks = looks(steady.states);
    expect(steadyLooks).toBe(1);
    const moving = searchWith({ now: () => (clock += 1000) });
    await moving.search.run(hash);
    expect(looks(moving.states)).toBeGreaterThan(steadyLooks);
  });

  it("ends an older search when a newer one starts, never showing its answer", async () => {
    servePile();
    server.use(
      http.get("/pile/{version}/offers/{file}", async ({ params }) => {
        if (params.file.startsWith("7233")) await delay(50);
        return HttpResponse.json(
          params.file === "7233-be-1.json"
            ? belgium
            : { v: 1, shard: params.file, offers: [] },
        );
      }),
    );
    const { search, states } = searchWith();
    const older = search.run(hash);
    await search.run("#all");
    await older;
    const done = states.filter((state) => state.status === "done");
    expect(done).toHaveLength(1);
    expect(search.getState()).toMatchObject({
      status: "done",
      result: { newestOnly: true },
    });
  });

  it("reads the pile again and searches once more when its version is removed", async () => {
    const NEXT = "20261202T230000Z";
    let version = FIXTURE_VERSION;
    servePile();
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ version, index: fixtureIndex() }),
      ),
      http.get("/pile/{version}/offers/{file}", ({ params }) => {
        if (params.version !== NEXT)
          return HttpResponse.json(
            { error: "no-such-version" },
            { status: 404 },
          );
        return HttpResponse.json(
          params.file === "7233-be-1.json"
            ? belgium
            : { v: 1, shard: params.file, offers: [] },
        );
      }),
    );
    const { search } = searchWith();
    const reading = search.run(hash);
    version = NEXT;
    await reading;
    const state = search.getState();
    if (state.status !== "done") throw new Error(state.status);
    expect(state.result.key).toContain(NEXT);
  });

  it("keeps each offer left out with its stage when the address asks (dbg)", async () => {
    servePile();
    const { search } = searchWith();
    await search.run(
      `#p=${plateOf({ families: ["7233"], countries: ["be"], maxYears: 1 })}&dbg=1`,
    );
    const state = search.getState();
    if (state.status !== "done") throw new Error(state.status);
    expect(state.result.dropped.length).toBe(
      Object.values(state.result.stages).reduce((a, b) => a + b, 0),
    );
    expect(
      state.result.dropped.every((left) => left.verdict.ok === false),
    ).toBe(true);
  });
});

describe("words alone over the whole pile (FR-14)", () => {
  type Built = { manifest: PileIndex["words"]; files: Record<string, string> };
  const legacy = JSON.parse(
    readFileSync(
      join(import.meta.dirname, "../test-fixtures/legacy-word-index.json"),
      "utf8",
    ),
  ) as { main: Built };

  it("finds the offers holding the words, a page at a time", async () => {
    const asked = servePile({
      index: { ...fixtureIndex(), words: legacy.main.manifest },
    });
    server.use(
      http.get("/pile/{version}/places.json", () =>
        HttpResponse.json({ v: 2, places: [], ambiguous: [] }),
      ),
      http.get("/pile/{version}/words/{file}", ({ params }) => {
        const text = legacy.main.files[`words/${params.file}`];
        if (text) return HttpResponse.json(JSON.parse(text));
        return HttpResponse.json(
          params.file.startsWith("b-") ? { p: {} } : { w: [], p: [] },
        );
      }),
    );
    const { search } = searchWith({
      now: () => Date.parse("2026-01-01T00:00:00Z"),
    });
    await search.run("#q=engineer");
    const first = search.getState();
    if (first.status !== "done" || !first.result.words)
      throw new Error(first.status);
    expect(asked).toEqual([]);
    expect(first.result.words.numbers.length).toBeGreaterThan(OFFERS_PER_PAGE);
    expect(first.result.offers).toHaveLength(OFFERS_PER_PAGE);
    expect(
      first.result.offers.every((offer) => /engineer/i.test(offer.t)),
    ).toBe(true);
    await search.more();
    const second = search.getState();
    if (second.status !== "done" || !second.result.words)
      throw new Error(second.status);
    expect(second.result.offers.length).toBe(
      Math.min(2 * OFFERS_PER_PAGE, first.result.words.numbers.length),
    );
    expect(second.result.words.next).toBe(second.result.offers.length);
  });
});
