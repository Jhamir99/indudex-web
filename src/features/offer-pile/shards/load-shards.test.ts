import { describe, expect, it } from "vitest";
import type { Offer } from "../pile/pile-files";
import { loadShards } from "./load-shards";

const offer = (id: string, f: string[]) => ({ id, f }) as Offer;
const pages: { [path: string]: { offers: Offer[] } } = {
  "offers/a.json": { offers: [offer("1", ["2144"]), offer("2", ["2144"])] },
  "offers/b.json": { offers: [offer("2", ["3151"])] },
};
const fetchPart = async (path: string) => {
  const page = pages[path];
  if (!page) throw new Error(`404 ${path}`);
  return page;
};

// The legacy's cases of loadShards (test/gates.test.mjs), and the eight at a time (FR-6).
describe("downloading the parts (FR-6)", () => {
  it("merges an offer found in two parts, with both families, and reports a missing part", async () => {
    const result = await loadShards(
      ["offers/a.json", "offers/b.json", "offers/missing.json"],
      fetchPart,
    );
    expect(result.offers).toHaveLength(2);
    expect(result.offers.find((o) => o.id === "2")?.f.toSorted()).toEqual([
      "2144",
      "3151",
    ]);
    expect(result.failed).toEqual(["offers/missing.json"]);
    expect(String(result.errors[0])).toMatch(/404/);
  });

  it("keeps downloading when the page fails on the news", async () => {
    const calls: number[] = [];
    const result = await loadShards(
      ["offers/a.json", "offers/b.json"],
      fetchPart,
      (done) => {
        calls.push(done);
        throw new Error("a first look that fails");
      },
    );
    expect([result.offers.length, calls.length]).toEqual([2, 2]);
  });

  it("asks eight parts at a time, no more", async () => {
    let open = 0;
    let most = 0;
    const files = Array.from({ length: 30 }, (_, i) => `offers/${i}.json`);
    await loadShards(files, async () => {
      open++;
      most = Math.max(most, open);
      await new Promise((resolve) => setTimeout(resolve, 5));
      open--;
      return { offers: [] };
    });
    expect(most).toBe(8);
  });

  it("gives the offers in so far after each part", async () => {
    const seen: number[] = [];
    await loadShards(
      ["offers/a.json", "offers/b.json"],
      fetchPart,
      (_done, _total, soFar) => {
        seen.push(soFar().length);
      },
    );
    expect(seen.at(-1)).toBe(2);
  });
});
