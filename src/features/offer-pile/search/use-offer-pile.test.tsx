import { act, renderHook, waitFor } from "@testing-library/react";
import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { paths } from "@/lib/api/schema";
import { encodePlate } from "@/shared/plate/codec";
import catalogueIds from "@/shared/plate/test-fixtures/catalogue-ids.json";
import type { CATALOGUE_NAMES } from "../pile/pile-files";
import {
  FIXTURE_VERSION,
  fixtureCatalogue,
  fixtureIndex,
  fixtureRegions,
  fixtureOffers,
} from "../test-fixtures";
import { useOfferPile } from "./use-offer-pile";

const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const server = setupServer(
  http.get("/pile", () =>
    HttpResponse.json({ version: FIXTURE_VERSION, index: fixtureIndex() }),
  ),
  http.get("/pile/{version}/regions.json", () =>
    HttpResponse.json(fixtureRegions()),
  ),
  http.get("/pile/{version}/catalogues/{file}", ({ params }) =>
    HttpResponse.json(
      fixtureCatalogue(
        params.file.replace(/\.json$/, "") as (typeof CATALOGUE_NAMES)[number],
      ),
    ),
  ),
  http.get("/pile/{version}/offers/{file}", ({ params }) =>
    HttpResponse.json(
      params.file === "7233-be-1.json"
        ? fixtureOffers("7233-be-1.json")
        : { v: 1, shard: params.file, offers: [] },
    ),
  ),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => window.history.replaceState(null, "", "/en"));
afterAll(() => server.close());

describe("useOfferPile (FR-16)", () => {
  it("says nothing is asked on an empty address", async () => {
    const { result } = renderHook(() => useOfferPile("en"));
    await waitFor(() =>
      expect(result.current.state.status).toBe("nothing-asked"),
    );
    expect(result.current.view).toBeNull();
  });

  it("follows the address and gives the offers kept, as a view", async () => {
    const { result } = renderHook(() => useOfferPile("en"));
    await waitFor(() =>
      expect(result.current.state.status).toBe("nothing-asked"),
    );
    const plate = encodePlate(
      { families: ["7233"], countries: ["be"] },
      catalogueIds.ids,
    );
    act(() => {
      window.history.replaceState(null, "", `/en#p=${plate}`);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    await waitFor(() => expect(result.current.state.status).toBe("done"));
    expect(result.current.view?.offers.length).toBeGreaterThan(0);
    expect(
      result.current.view?.offers.every((offer) => offer.cc === "be"),
    ).toBe(true);
    expect(result.current.pile?.version).toBe(FIXTURE_VERSION);
    expect(Object.keys(result.current.pile?.regions.regions ?? {})).toContain(
      "es",
    );
  });
});
