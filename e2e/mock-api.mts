// A small indudex-api for the e2e's server-side requests (009's sources page asks the API from the site's server,
// which Playwright's `page.route` never sees): `/pile` answered from 004's real fixture index, `/health` for
// Playwright to wait on. Run by playwright.config.ts as a web server on MOCK_API_PORT.
import { readFileSync } from "node:fs";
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

createServer((request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  const json = (status: number, body: unknown) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  if (path === "/health") return json(200, { ok: true });
  if (path === "/pile") return json(200, { version: VERSION, index });
  return json(404, { error: "no-such-file" });
}).listen(port, () => console.log(`mock indudex-api on ${port}`));
