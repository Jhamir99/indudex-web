import { describe, expect, it } from "vitest";
import { bucketOf } from "@/features/offer-pile";
import { decodePlate } from "@/shared/plate/codec";
import { LOOKUP_FILES, readOfferFrom } from "./read-offer";
import { fixtureOffer, GONE_ID, testFiles, VERSION } from "./test-pile";

// The offer read on the server (spec FR-1, FR-3, FR-4).

const plateOf = (hash: string) => new URLSearchParams(hash.slice(1)).get("p")!;

describe("readOfferFrom", () => {
  it("reads the one file the id is filed in, and the offer with its own source and the degrees", async () => {
    const files = testFiles();
    const read = await readOfferFrom(fixtureOffer.id, files);
    expect(files.asked).toEqual([
      `${VERSION}/lookup/${bucketOf(fixtureOffer.id, LOOKUP_FILES)}.json`,
    ]);
    expect(read).toMatchObject({ kind: "offer", offer: fixtureOffer });
    if (read.kind !== "offer") return;
    expect(Object.keys(read.sources)).toEqual(["vdab"]);
    expect(read.degrees.degrees.length).toBeGreaterThan(0);
  });

  it("links an offer, and one gone, to a search of its occupations in its country", async () => {
    const { ids } = await import("@/features/offer-pile").then(
      async ({ readPile }) => readPile(testFiles()),
    );
    const found = await readOfferFrom(fixtureOffer.id, testFiles());
    const gone = await readOfferFrom(GONE_ID, testFiles());
    expect(gone).toMatchObject({
      kind: "gone",
      gone: { t: "Soldador TIG", f: ["7212"], cc: "es" },
    });
    for (const [read, families, countries] of [
      [found, ["7233"], ["be"]],
      [gone, ["7212"], ["es"]],
    ] as const) {
      if (read.kind !== "offer" && read.kind !== "gone") throw new Error();
      expect(read.similar).toMatch(/^#p=/);
      expect(decodePlate(plateOf(read.similar), ids)).toMatchObject({
        families,
        countries,
      });
    }
  });

  it("says unknown for an id no file holds, a file not written, or no id at all", async () => {
    for (const id of ["Ab3_x9Zq", "not-an-id", "../index", ""])
      expect(await readOfferFrom(id, testFiles())).toEqual({
        kind: "unknown",
      });
  });

  it("says failed when the pile does not answer", async () => {
    expect(
      await readOfferFrom(
        fixtureOffer.id,
        testFiles(undefined, { down: true }),
      ),
    ).toEqual({ kind: "failed" });
  });
});
