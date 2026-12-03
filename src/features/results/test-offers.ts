import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { LoadedPile, Offer } from "@/features/offer-pile";

// Real offers and the index's sources from 004's fixtures (src/features/offer-pile/test-fixtures/, its README says where
// they come from), read from disk: a test may not import another feature's files.
const folder = join(import.meta.dirname, "../offer-pile/test-fixtures");
const read = <Data>(path: string): Data =>
  JSON.parse(readFileSync(join(folder, path), "utf8")) as Data;

export const realOffers = (): Offer[] =>
  read<{ offers: Offer[] }>("offers/latest.json").offers;
export const realIndex = (): LoadedPile["index"] => read("index.json");
export const offer = (fields: Partial<Offer>): Offer => ({
  id: "o1",
  t: "Técnico de mantenimiento",
  c: "Acme",
  l: "",
  cc: "es",
  ci: "Vic",
  d: "2026-12-01",
  u: "https://example.org/jobs/1",
  s: "feinaactiva",
  f: ["7233"],
  ...fields,
});
