import { describe, expect, it } from "vitest";
import { normaliseProfile } from "@/shared/plate/profile";
import type { Offer } from "../pile/pile-files";
import type { SearchResult } from "./run-search";
import { viewOf } from "./view";

const offer = (id: string, s: string): Offer => ({
  id,
  t: "Engineer",
  c: "Acme",
  l: "",
  cc: "de",
  ci: "",
  d: "2026-12-01",
  u: "https://example.org/1",
  s,
  f: ["2144"],
});

describe("the view of a result (FR-11, FR-15)", () => {
  it("gives the intermediaries' offers apart, order kept", () => {
    const profile = normaliseProfile({});
    const result: SearchResult = {
      key: "k",
      offers: [offer("a", "ba"), offer("b", "jooble"), offer("c", "brz")],
      judged: 3,
      failed: [],
      stages: {},
      dropped: [],
      search: { ...profile, places: [], km: 100 },
      reading: {
        words: [],
        placeWords: [],
        towns: [],
        countries: [],
        said: [],
      },
      areas: [],
      newestOnly: false,
      viaSources: ["jooble"],
    };
    const view = viewOf(result, () => "", Date.parse("2026-12-02"));
    expect(view.offers.map((o) => o.id)).toEqual(["a", "c"]);
    expect(view.via.map((o) => o.id)).toEqual(["b"]);
    expect(view.left).toEqual({ REGION: 0, POSTED: 0, WORDS: 0 });
  });
});
