import { readFileSync } from "node:fs";
import { join } from "node:path";
import type {
  Catalogues,
  OffersPart,
  PileIndex,
  Places,
  Regions,
  WordFile,
} from "./pile/pile-files";

// The real pile of test-fixtures/ (its README says where it comes from), read for tests.

const folder = join(import.meta.dirname, "test-fixtures");
const read = <Data>(path: string): Data =>
  JSON.parse(readFileSync(join(folder, path), "utf8")) as Data;

export const fixtureIndex = () => read<PileIndex>("index.json");
export const fixturePlaces = () => read<Places>("places.json");
export const fixtureRegions = () => read<Regions>("regions.json");
export const fixtureCatalogue = <Name extends keyof Catalogues>(name: Name) =>
  read<Catalogues[Name]>(`catalogues/${name}.json`);
export const fixtureOffers = (file: "latest.json" | "7233-be-1.json") =>
  read<OffersPart>(`offers/${file}`);
export const fixtureWords = <File extends WordFile>(file: string) =>
  read<File>(`words/${file}`);
export const FIXTURE_VERSION = "20261202T210919Z";
