import { describe, expect, it } from "vitest";
import { fixtureOffers } from "../test-fixtures";
import { newestFirst, sortOffers, splitVia } from "./order";

// The legacy's cases of sortOffers (test/gates.test.mjs), newestFirst and splitVia (test/search.test.mjs).
const search = { countries: ["es", "nl"] };

describe("the list's order (FR-11)", () => {
  it("puts the visitor's countries first in their order, newest first inside, others and remote last", () => {
    const sorted = sortOffers(
      [
        { id: "1", cc: "nl", d: "2026-09-01" },
        { id: "2", cc: "es", d: "2026-08-01" },
        { id: "3", cc: "es", d: "2026-09-02" },
        { id: "4", cc: "xx", d: "2026-09-03" },
        { id: "5", cc: "fr", d: "2026-09-03" },
      ],
      search,
      Date.parse("2026-09-10"),
    );
    expect(sorted.map((offer) => `${offer.cc}:${offer.d}`)).toEqual([
      "es:2026-09-02",
      "es:2026-08-01",
      "nl:2026-09-01",
      "fr:2026-09-03",
      "xx:2026-09-03",
    ]);
  });

  it("puts unknown countries after remote work, written zz or empty", () => {
    const sorted = sortOffers(
      [
        { id: "u", cc: "zz", d: "2026-09-03" },
        { id: "e", cc: "", d: "2026-09-03" },
        { id: "r", cc: "xx", d: "2026-09-01" },
        { id: "f", cc: "fr", d: "2026-08-01" },
      ],
      search,
      Date.parse("2026-09-10"),
    );
    expect(sorted.map((offer) => offer.id)).toEqual(["f", "r", "e", "u"]);
  });

  it("orders offers of the same day by id, whatever order they came in", () => {
    const day = [
      { id: "c", cc: "es", d: "2026-09-02" },
      { id: "a", cc: "es", d: "2026-09-02" },
      { id: "b", cc: "es", d: "2026-09-02" },
    ];
    expect(
      [sortOffers(day, search), sortOffers([...day].reverse(), search)].map(
        (list) => list.map((offer) => offer.id).join(""),
      ),
    ).toEqual(["abc", "abc"]);
  });

  it("puts an offer more than six months old after all the others", () => {
    const aged = sortOffers(
      [
        { id: "old-es", cc: "es", d: "2025-12-01" },
        { id: "new-nl", cc: "nl", d: "2026-09-01" },
        { id: "es", cc: "es", d: "2026-08-01" },
        { id: "undated", cc: "es" },
      ],
      search,
      Date.parse("2026-10-07"),
    );
    expect(aged.map((offer) => offer.id)).toEqual([
      "es",
      "undated",
      "new-nl",
      "old-es",
    ]);
  });

  it("gives the same list of real offers in any arrival order", () => {
    const offers = fixtureOffers("latest.json").offers;
    const shuffled = [...offers].sort((a, b) => a.u.localeCompare(b.u));
    const ids = (list: readonly { id: string }[]) =>
      list.map((offer) => offer.id);
    expect(ids(sortOffers(shuffled, { countries: ["de", "es"] }))).toEqual(
      ids(sortOffers([...offers].reverse(), { countries: ["de", "es"] })),
    );
    expect(ids(newestFirst(shuffled))).toEqual(ids(newestFirst(offers)));
  });
});

describe("newest first and the intermediaries apart", () => {
  it("orders newest first, undated last, the same day by id", () => {
    expect(
      newestFirst([
        { id: "1", d: "2026-08-01" },
        { id: "2", d: "2026-09-03" },
        { id: "3", d: "" },
      ]).map((offer) => offer.d),
    ).toEqual(["2026-09-03", "2026-08-01", ""]);
    expect(
      [
        newestFirst([
          { id: "b", d: "2026-09-03" },
          { id: "a", d: "2026-09-03" },
        ]),
        newestFirst([
          { id: "a", d: "2026-09-03" },
          { id: "b", d: "2026-09-03" },
        ]),
      ].map((list) => list.map((offer) => offer.id).join("")),
    ).toEqual(["ab", "ab"]);
  });

  it("splits the intermediaries' offers from the employers' own, order kept", () => {
    const split = splitVia(
      [
        { s: "jobtech", t: "a" },
        { s: "jooble", t: "b" },
        { s: "lever", t: "c" },
      ],
      (source) => source === "jooble",
    );
    expect([
      split.origin.map((offer) => offer.t),
      split.via.map((offer) => offer.t),
    ]).toEqual([["a", "c"], ["b"]]);
  });
});
