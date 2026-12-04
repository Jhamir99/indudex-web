// Writes src/features/directory/test-fixtures/: a slice of a real published version's directory, for the Index's
// tests (010-company-directory T001).
//
//   node scripts/directory-fixtures.mts <a version folder with companies.json, companies/no.json, cards/0.json> \
//                                       <checkout of indudex-scrapper, built with `pnpm build`>
//
// The slice: the 150 employers with most offers and every employer whose card is in cards/0.json (found by the
// scrapper's own cardKey); Norway's first 400 register companies and those whose card is in that file; that card file;
// the scrapper's activities catalogue. Our processor's shape, not the legacy's: the directory's `more` count dropped, and
// a card's town without a country dropped (indudex.com's legacy files have both; indudex-api 005 T003). Run by hand
// when the shapes change; the result is committed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [version, scrapper] = process.argv.slice(2);
if (!version || !scrapper) {
  console.error(
    "usage: node scripts/directory-fixtures.mts <version folder> <scrapper checkout>",
  );
  process.exit(1);
}
const { cardKey } = await import(
  pathToFileURL(resolve(scrapper, "dist/features/companies/index.js")).href
);
const read = (path: string) =>
  JSON.parse(readFileSync(join(version, path), "utf8"));
const out = resolve(
  import.meta.dirname,
  "../src/features/directory/test-fixtures",
);
mkdirSync(join(out, "companies"), { recursive: true });
mkdirSync(join(out, "cards"), { recursive: true });
const write = (path: string, data: unknown) =>
  writeFileSync(join(out, path), JSON.stringify(data));

type Row = [string, number, string, Record<string, number>, string, string];
const cards = read("cards/0.json") as {
  v: number;
  cards: Record<string, { l?: [string, string, number][] }>;
};
const inFile = new Set(Object.keys(cards.cards));

const directory = read("companies.json") as {
  v: number;
  generated_at: string;
  groups: unknown;
  companies: Row[];
  local: Record<string, number>;
  more?: number;
};
const top = new Set(directory.companies.slice(0, 150));
const rows = directory.companies.filter(
  (row) => top.has(row) || inFile.has(cardKey(row[0])),
);
write("companies.json", {
  v: directory.v,
  generated_at: directory.generated_at,
  groups: directory.groups,
  companies: rows,
  local: directory.local,
});

const norway = read("companies/no.json") as {
  v: number;
  companies: [string, string, string, string][];
};
write("companies/no.json", {
  v: norway.v,
  companies: norway.companies.filter(
    (row, i) => i < 400 || inFile.has(cardKey(row[0], "no")),
  ),
});

for (const card of Object.values(cards.cards))
  if (card.l) card.l = card.l.filter(([, country]) => country !== "");
write("cards/0.json", cards);

writeFileSync(
  join(out, "activities.json"),
  readFileSync(join(scrapper, "catalogues/activities.json")),
);
console.log(
  `wrote ${rows.length} employers, ${Object.keys(cards.cards).length} cards into ${out}`,
);
