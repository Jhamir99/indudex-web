// A small indudex-api for the e2e's server-side requests (009's sources page and 011's offer page ask the API from the
// site's server, which Playwright's `page.route` never sees): `/pile` answered from 004's real fixture index, its
// catalogues and regions, the lookup files of its offers (filed as indudex-scrapper's 022 files them, with one offer
// gone), `/health` for Playwright to wait on. Run by playwright.config.ts as a web server on MOCK_API_PORT.
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";

const port = Number(process.env.MOCK_API_PORT ?? 4100);
const index = JSON.parse(
  readFileSync(
    join(process.cwd(), "src/features/offer-pile/test-fixtures/index.json"),
    "utf8",
  ),
);
const VERSION = "20261202T210919Z";
const fixtures = join(process.cwd(), "src/features/offer-pile/test-fixtures");
const read = (path: string) =>
  JSON.parse(readFileSync(join(fixtures, path), "utf8"));

// The processor's FNV-1a over an id's code points, modulo 4,096.
const LOOKUP_FILES = 4096;
const bucketOf = (piece: string) => {
  let x = 2_166_136_261;
  for (const c of piece) {
    x ^= c.codePointAt(0) as number;
    x = Math.imul(x, 16_777_619) >>> 0;
  }
  return x % LOOKUP_FILES;
};
type Lookup = {
  v: 1;
  offers: Record<string, unknown>;
  gone?: Record<string, unknown>;
};
const lookup = new Map<number, Lookup>();
const fileOf = (id: string) => {
  const n = bucketOf(id);
  if (!lookup.has(n)) lookup.set(n, { v: 1, offers: {} });
  return lookup.get(n) as Lookup;
};
for (const name of readdirSync(join(fixtures, "offers")))
  for (const offer of read(`offers/${name}`).offers as { id: string }[])
    fileOf(offer.id).offers[offer.id] = offer;
const GONE_ID = "Zz9_gone";
(fileOf(GONE_ID).gone ??= {})[GONE_ID] = {
  t: "Soldador TIG",
  f: ["7212"],
  cc: "es",
};

createServer((request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  const json = (status: number, body: unknown) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  if (path === "/health") return json(200, { ok: true });
  if (path === "/pile") return json(200, { version: VERSION, index });
  const file = path.match(
    new RegExp(
      `^/pile/${VERSION}/(catalogues/[a-z-]+\\.json|regions\\.json|lookup/(\\d+)\\.json)$`,
    ),
  );
  if (file?.[2] !== undefined) {
    const found = lookup.get(Number(file[2]));
    return found ? json(200, found) : json(404, { error: "no-such-file" });
  }
  if (file) {
    try {
      return json(200, read(file[1] as string));
    } catch {
      return json(404, { error: "no-such-file" });
    }
  }
  return json(404, { error: "no-such-file" });
}).listen(port, () => console.log(`mock indudex-api on ${port}`));
