import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  bucketOf,
  type OfferLookup,
  PileRequestError,
  type pileFilesOf,
} from "@/features/offer-pile";
import { LOOKUP_FILES } from "./read-offer";

// The real pile of 004's fixtures, read from disk (a test may not import another feature's files), and one lookup file
// written as the processor writes it: the files the offer's page reads, without the API.

const folder = join(import.meta.dirname, "../offer-pile/test-fixtures");
const read = (path: string): unknown =>
  JSON.parse(readFileSync(join(folder, path), "utf8"));

export const VERSION = "20261202T210919Z";
export const fixtureOffer = (
  read("offers/7233-be-1.json") as OfferLookup & {
    offers: OfferLookup["offers"][string][];
  }
).offers[0]!;
export const GONE_ID = "Zz9_gone";

type Files = ReturnType<typeof pileFilesOf>;

export function testFiles(
  lookup: OfferLookup = {
    v: 1,
    offers: { [fixtureOffer.id]: fixtureOffer },
    gone: { [GONE_ID]: { t: "Soldador TIG", f: ["7212"], cc: "es" } },
  },
  { down = false } = {},
): Files & { asked: string[] } {
  const asked: string[] = [];
  const files = {
    asked,
    current: async () => {
      if (down) throw new PileRequestError(0, null, "/pile");
      return { version: VERSION, index: read("index.json") };
    },
    catalogue: async (_: string, name: string) =>
      read(`catalogues/${name}.json`),
    regions: async () => read("regions.json"),
    lookup: async (version: string, file: number) => {
      asked.push(`${version}/lookup/${file}.json`);
      const ids = [
        ...Object.keys(lookup.offers),
        ...Object.keys(lookup.gone ?? {}),
      ];
      if (!ids.some((id) => bucketOf(id, LOOKUP_FILES) === file))
        throw new PileRequestError(404, "no-such-file", `lookup/${file}.json`);
      return lookup;
    },
  };
  return files as unknown as Files & { asked: string[] };
}
