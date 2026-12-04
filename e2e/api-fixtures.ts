import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

// indudex-api answered by Playwright from 004's real fixtures (src/features/offer-pile/test-fixtures/, its README says
// where they come from), for the specs of the search page, its results and the CV reader (whose job titles are its
// own fixture).

const fixtures = join(process.cwd(), "src/features/offer-pile/test-fixtures");
const file = (path: string) => readFileSync(join(fixtures, path), "utf8");
const VERSION = "20261202T210919Z";
const EMPTY = (shard: string) => JSON.stringify({ v: 1, shard, offers: [] });
// A plate made by the legacy's own code: families 7233 and 2144 in Belgium and Spain.
export const legacyPlates = JSON.parse(
  readFileSync(
    join(process.cwd(), "src/shared/plate/test-fixtures/legacy-plates.json"),
    "utf8",
  ),
) as { made: { profile: Record<string, unknown>; plate: string }[] };

export async function serveApi(page: Page) {
  await page.route("http://localhost:4000/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (body: string) =>
      route.fulfill({ contentType: "application/json", body });
    if (path === "/pile")
      return json(
        JSON.stringify({
          version: VERSION,
          index: JSON.parse(file("index.json")),
        }),
      );
    const inVersion = path.replace(`/pile/${VERSION}/`, "");
    // The Index's files (010): the directory's real slice; a register or card file not in it is empty or missing.
    const directory = (path: string) =>
      readFileSync(
        join(process.cwd(), "src/features/directory/test-fixtures", path),
        "utf8",
      );
    if (inVersion === "companies.json")
      return json(directory("companies.json"));
    if (inVersion === "catalogues/activities.json")
      return json(directory("activities.json"));
    if (inVersion === "companies/no.json")
      return json(directory("companies/no.json"));
    if (inVersion === "cards/0.json") return json(directory("cards/0.json"));
    if (inVersion.startsWith("cards/")) return json('{"v":2,"cards":{}}');
    // The CV reader's job titles (007), the scrapper's own catalogue.
    if (inVersion === "catalogues/family-titles.json")
      return json(
        readFileSync(
          join(
            process.cwd(),
            "src/features/cv-reader/test-fixtures/family-titles.json",
          ),
          "utf8",
        ),
      );
    if (
      inVersion.startsWith("catalogues/") ||
      inVersion === "regions.json" ||
      inVersion === "places.json"
    )
      return json(file(inVersion));
    if (inVersion.startsWith("offers/")) {
      const name = inVersion.slice("offers/".length);
      return json(
        name === "7233-be-1.json" || name === "latest.json"
          ? file(`offers/${name}`)
          : EMPTY(name),
      );
    }
    if (inVersion.startsWith("words/")) {
      const name = inVersion.slice("words/".length);
      if (["t-0.json", "b-0.json", "c-es.json", "o-0.json"].includes(name))
        return json(file(`words/${name}`));
      return json(
        name.startsWith("b-")
          ? '{"p":{}}'
          : name.startsWith("o-")
            ? '{"v":1,"offers":[]}'
            : name.startsWith("c-")
              ? '{"p":""}'
              : '{"w":[],"p":[]}',
      );
    }
    return route.fulfill({
      status: 404,
      contentType: "application/json",
      body: '{"error":"no-such-file"}',
    });
  });
}
