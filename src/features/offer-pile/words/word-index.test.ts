import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { paths } from "@/lib/api/schema";
import { fold } from "../argus/text";
import {
  type Offer,
  type PileIndex,
  pileFiles,
  type WordFile,
} from "../pile/pile-files";
import {
  bucketOf,
  decodeNumbers,
  type FetchWordFile,
  offersNumbered,
  offersWithWords,
} from "./word-index";
import { matchesWords, wordsOf } from "./words";

// The legacy's test/word-index.test.mjs, over the index its own builder wrote for the same records
// (test-fixtures/legacy-word-index.json, its README says how).

type Built = { manifest: PileIndex["words"]; files: Record<string, string> };
type TestOffer = Partial<Offer> & { id: string; s: string; d: string };
const fixture = JSON.parse(
  readFileSync(
    join(import.meta.dirname, "../test-fixtures/legacy-word-index.json"),
    "utf8",
  ),
) as {
  records: TestOffer[];
  main: Built;
  company: Built & { records: TestOffer[] };
  catalan: Built & { records: TestOffer[] };
};

// A file the builder left out for having nothing in it is answered empty, as the builder wrote it.
const reader =
  (built: Built): FetchWordFile =>
  async <File extends WordFile>(path: string) => {
    const text = built.files[path];
    if (text) return JSON.parse(text) as File;
    if (/\/t-\d+\.json$/.test(path)) return { w: [], p: [] } as unknown as File;
    if (/\/b-\d+\.json$/.test(path)) return { p: {} } as unknown as File;
    throw new Error(`404 ${path}`);
  };
const NAMES: { [cc: string]: string } = {
  de: "Germany",
  es: "Spain",
  at: "Austria",
  xx: "Remote",
  zz: "Country not stated",
};
const countryName = (cc: string) => NAMES[cc || "zz"] ?? "";
const isVia = (source: string) => source === "jooble";

async function viaIndex(built: Built, words: string[]) {
  const read = reader(built);
  const numbers = await offersWithWords(built.manifest, words, read, (cc) =>
    fold(countryName(cc)),
  );
  return (
    await offersNumbered(built.manifest, numbers, read, new Map())
  ).offers.map((offer) => offer.id);
}
// The plain way: every offer through matchesWords, the intermediaries' last, newest first.
function plain(query: string) {
  const words = wordsOf(query);
  return fixture.records
    .filter((offer) => matchesWords({ c: "", ...offer }, words, countryName))
    .sort(
      (a, b) =>
        Number(isVia(a.s)) - Number(isVia(b.s)) ||
        b.d.localeCompare(a.d) ||
        a.id.localeCompare(b.id),
    )
    .map((offer) => offer.id);
}

describe("the word index (FR-14)", () => {
  it("finds exactly what matching every offer finds, in the same order", async () => {
    const queries = [
      "mooring engineer",
      "mooring",
      "engineer",
      "elektro",
      "ingenieur",
      "ingeniero",
      "c++",
      "it",
      "qa",
      "ux",
      "sap",
      "schweisser",
      "schweißer",
      "tecnico",
      "técnico",
      "orsted",
      "equipe",
      "munchen",
      "linz",
      "wien graz",
      "germ",
      "spa",
      "remote",
      "not stated",
      "traducido",
      "zzzz",
      "ma",
      "er",
      "eer",
      "enigneer",
      "m/w/d",
      "(python)",
      "offshore engineer",
      "ingeniero bilbao",
    ];
    // And every two- to five-letter piece of the titles.
    for (const title of new Set(
      fixture.records.map((offer) =>
        fold(offer.t?.replace(/ Wien$/, "") ?? ""),
      ),
    ))
      for (let k = 0; k + 5 <= title.length; k += 3)
        queries.push(title.slice(k, k + 2), title.slice(k, k + 5));
    let checked = 0;
    for (const query of new Set(queries)) {
      if (!wordsOf(query).length) continue;
      expect([query, await viaIndex(fixture.main, wordsOf(query))]).toEqual([
        query,
        plain(query),
      ]);
      checked++;
    }
    expect(checked).toBeGreaterThan(60);
  });

  it("keeps its numbers in blocks, the intermediaries after the rest", async () => {
    const { manifest, files } = fixture.main;
    expect(manifest.n).toBe(fixture.records.length);
    expect(manifest.via).toBe(
      fixture.records.filter((offer) => !isVia(offer.s)).length,
    );
    expect(
      decodeNumbers(JSON.parse(files["words/c-de.json"] ?? "{}").p),
    ).toHaveLength(fixture.records.filter((offer) => offer.cc === "de").length);
    const blocks = new Map<number, Offer[]>();
    const first = await offersNumbered(
      manifest,
      [0, 1, 260],
      reader(fixture.main),
      blocks,
    );
    expect(first.offers).toHaveLength(3);
    expect(blocks.size).toBe(2);
  });

  it("finds a company by its key alone, and short words whole", async () => {
    const ids = async (words: string[]) =>
      (await viaIndex(fixture.company, words)).sort();
    expect(await ids(["@alan"])).toEqual(["a1", "a2"]);
    expect(await ids(wordsOf("cad"))).toEqual(["p2"]);
    expect(await ids(wordsOf("it"))).toEqual(["p4"]);
  });

  it("finds an offer by its Catalan title", async () => {
    const ids = async (query: string) =>
      (await viaIndex(fixture.catalan, wordsOf(query))).sort();
    expect(await ids("manteniment")).toEqual(["m1", "m2"]);
    expect(await ids("mantenimiento")).toEqual(["m1", "m2"]);
  });
});

describe("the word index through indudex-api", () => {
  const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
  const asked: string[] = [];
  const server = setupServer(
    http.get("/pile/{version}/words/{file}", ({ params }) => {
      asked.push(params.file);
      const text = fixture.main.files[`words/${params.file}`];
      if (text) return HttpResponse.json(JSON.parse(text));
      if (params.file.startsWith("t-"))
        return HttpResponse.json({ w: [], p: [] });
      if (params.file.startsWith("b-")) return HttpResponse.json({ p: {} });
      return HttpResponse.json({ error: "no-such-file" }, { status: 404 });
    }),
  );
  beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
  afterEach(() => {
    asked.length = 0;
  });
  afterAll(() => server.close());
  const fromApi: FetchWordFile = (path) =>
    pileFiles.words("20261202T210919Z", path);

  it("asks only the files of the words typed, then only the blocks of the page", async () => {
    const { manifest } = fixture.main;
    const numbers = await offersWithWords(
      manifest,
      ["engineer", "qa"],
      fromApi,
    );
    expect(numbers.length).toBeGreaterThan(0);
    const pieceFiles = asked.filter((file) => file.startsWith("t-"));
    expect(pieceFiles).toHaveLength(1);
    expect(asked).toContain(`b-${bucketOf("qa", manifest.pairs)}.json`);
    expect(asked).toHaveLength(2);
    asked.length = 0;
    const blocks = new Map<number, Offer[]>();
    const page = numbers.filter((n) => n < manifest.block);
    await offersNumbered(manifest, page, fromApi, blocks);
    expect(asked).toEqual(["o-0.json"]);
    asked.length = 0;
    await offersNumbered(manifest, numbers, fromApi, blocks);
    const later = [
      ...new Set(numbers.map((n) => Math.floor(n / manifest.block))),
    ].filter((k) => k > 0);
    expect(later.length).toBeGreaterThan(0);
    expect(asked.toSorted()).toEqual(
      later.map((k) => `o-${k}.json`).toSorted(),
    );
  });
});
