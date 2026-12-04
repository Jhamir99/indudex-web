// Writes src/features/cv-reader/test-fixtures/family-titles.json: the job titles' catalogue indudex-scrapper
// publishes in each version (its 019-cv-titles), built by its own `cvTitles` over its committed catalogues, which the
// CV reader's tests read (007-cv-reader T001).
//
//   node scripts/cv-titles.mts <checkout of indudex-scrapper, built with `pnpm build`>
//
// Run by hand when the scrapper's catalogues or title rules change; the result is committed.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const scrapperDir = process.argv[2];
if (!scrapperDir) {
  console.error("usage: node scripts/cv-titles.mts <scrapper checkout>");
  process.exit(1);
}

const load = (path: string) =>
  import(pathToFileURL(resolve(scrapperDir, "dist", path)).href);
const { readCatalogue } = await load("shared/catalogues/read-catalogue.js");
const { cvTitles } = await load("features/gate/titles/cv-titles.js");
const commit = execFileSync("git", ["-C", scrapperDir, "rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();

const [families, isco, titles] = await Promise.all(
  ["families", "isco", "titles"].map((name) => readCatalogue(name)),
);
const day = execFileSync(
  "git",
  ["-C", scrapperDir, "log", "-1", "--format=%cs"],
  { encoding: "utf8" },
).trim();
const out = resolve(
  import.meta.dirname,
  "../src/features/cv-reader/test-fixtures/family-titles.json",
);
writeFileSync(out, JSON.stringify(cvTitles(families, { isco, titles }, day)));
console.log(`wrote ${out} from indudex-scrapper@${commit.slice(0, 7)}`);
