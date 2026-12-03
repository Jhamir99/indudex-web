import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// The search page (005-filters) end to end, on mobile, tablet and desktop. indudex-api is answered by Playwright from
// 004's real fixtures (src/features/offer-pile/test-fixtures/, its README says where they come from).

const fixtures = join(process.cwd(), "src/features/offer-pile/test-fixtures");
const file = (path: string) => readFileSync(join(fixtures, path), "utf8");
const VERSION = "20261202T210919Z";
const EMPTY = (shard: string) => JSON.stringify({ v: 1, shard, offers: [] });
// A plate made by the legacy's own code: families 7233 and 2144 in Belgium and Spain.
const legacyPlates = JSON.parse(
  readFileSync(
    join(process.cwd(), "src/shared/plate/test-fixtures/legacy-plates.json"),
    "utf8",
  ),
) as { made: { profile: Record<string, unknown>; plate: string }[] };

async function serveApi(page: Page) {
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

const bar = (page: Page) =>
  page.getByRole("searchbox", {
    name: /Title, company|Puesto, empresa|Lloc de feina/,
  });
const filtersButton = (page: Page) =>
  page.getByRole("button", { name: /^(Filters|Filtros|Filtres)/ });

test.beforeEach(async ({ page }) => {
  await serveApi(page);
});

test("the page in each language, its heading and its bar", async ({ page }) => {
  for (const [path, heading] of [
    ["/en", "Technical job search across Europe"],
    ["/es", "Buscador de empleo técnico en Europa"],
    ["/cat", "Cercador de feina tècnica a Europa"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(bar(page)).toBeVisible();
    await expect(filtersButton(page)).toBeVisible();
  }
});

test("typed words go into the address, and a town brings the distance", async ({
  page,
}) => {
  await page.goto("/en");
  await bar(page).fill("PLC");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/#q=PLC$/);
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await bar(page).fill("PLC Girona");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("combobox")).toBeVisible();
  await page.getByRole("combobox").selectOption("50");
  await expect(page).toHaveURL(/r=50/);
});

test("ticks in the panel go into the plate when the panel closes", async ({
  page,
}) => {
  await page.goto("/es");
  await filtersButton(page).click();
  await page.getByRole("checkbox", { name: "Bélgica" }).click();
  await expect(filtersButton(page)).toHaveText(/Filtros · 1/);
  await expect(page).not.toHaveURL(/#p=/);
  await filtersButton(page).click();
  await expect(page).toHaveURL(/#p=/);
  await expect(
    page.getByRole("status").filter({ hasText: /encaja|Ninguna oferta/ }),
  ).toBeVisible();
});

test("Back after two searches shows the first", async ({ page }) => {
  await page.goto("/en");
  await bar(page).fill("engineer");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/#q=engineer$/);
  await bar(page).fill("technician");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/#q=technician$/);
  await page.goBack();
  await expect(page).toHaveURL(/#q=engineer$/);
  await expect(bar(page)).toHaveValue("engineer");
});

test("a plate made by the old site, pasted in the bar, sets the filters", async ({
  page,
}) => {
  const made = legacyPlates.made.find(
    (entry) => !entry.profile.place && Object.keys(entry.profile).length > 2,
  );
  if (!made) throw new Error("no legacy plate");
  await page.goto("/en");
  await bar(page).fill(made.plate);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(new RegExp(`#p=${made.plate}$`));
  await expect(bar(page)).toHaveValue("");
  await expect(filtersButton(page)).toHaveText(/Filters · \d/);
});

test("Copy puts the code on the clipboard", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "clipboard permissions are Chromium's");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en");
  await filtersButton(page).click();
  await page.getByRole("checkbox", { name: "Spain" }).click();
  const code = await page
    .getByRole("textbox", { name: "Your code" })
    .inputValue();
  await page.getByRole("button", { name: "Copy the code" }).click();
  await expect(page.getByText("Copied to the clipboard")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
});

test("the panel is one column on a phone and two from tablet width, with no horizontal scroll", async ({
  page,
}, testInfo) => {
  await page.goto("/en");
  await filtersButton(page).click();
  const columns = await page
    .locator("#filters-panel > .grid")
    .evaluate(
      (grid) => getComputedStyle(grid).gridTemplateColumns.split(" ").length,
    );
  expect(columns).toBe(testInfo.project.name === "mobile" ? 1 : 2);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`no accessibility violations with the panel open, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/en");
    await filtersButton(page).click();
    await page.getByRole("checkbox", { name: "Spain" }).click();
    await page.getByRole("button", { name: /^Regions of Spain/ }).click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
