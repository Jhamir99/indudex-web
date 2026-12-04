import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { serveApi } from "./api-fixtures";

// The first page (008-home) end to end, on mobile, tablet and desktop: with nothing asked, the search page says how
// many offers it lists (the figures turn, then land), how it works, and when the offers were updated.

const how = (page: Page) =>
  page.getByRole("region", {
    name: /^(How it works|Cómo funciona|Com funciona)$/,
  });
const count = (page: Page) =>
  page.locator("p", {
    hasText: /offers listed|ofertas publicadas|ofertes publicades/,
  });
const bar = (page: Page) =>
  page.getByRole("searchbox", { name: /Title, company/ });

test.beforeEach(async ({ page }) => {
  await serveApi(page);
});

test("the first page lands its count, shows How it works and when the offers were updated", async ({
  page,
}) => {
  // The pile's index held back a moment, so the figures are seen turning.
  await page.route("http://localhost:4000/pile", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.fallback();
  });
  await page.goto("/en");
  await expect(count(page).locator(".roll__col").first()).toBeVisible();
  await expect(count(page)).toHaveText("464,837 offers listed");
  await expect(count(page).locator(".roll__col")).toHaveCount(0);
  await expect(how(page).getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText(/^Offers updated .* ago/)).toBeVisible();
});

test("the server's HTML holds How it works and what the count counts", async ({
  request,
}) => {
  const html = await (await request.get("/en")).text();
  expect(html).toContain("How it works");
  expect(html).toContain("Your CV and filters are never sent anywhere.");
  expect(html).toContain("offers listed");
});

test("a search puts the first page away, and Back brings it again", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(count(page)).toHaveText("464,837 offers listed");
  await bar(page).fill("engineer");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(how(page)).toBeHidden();
  await expect(count(page)).toBeHidden();
  await page.goBack();
  await expect(how(page)).toBeVisible();
  await expect(count(page)).toHaveText("464,837 offers listed");
});

test("with reduced motion the number appears without turning", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("http://localhost:4000/pile", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.fallback();
  });
  await page.goto("/en");
  await expect(count(page)).toHaveText("… offers listed");
  await expect(count(page).locator(".roll__col")).toHaveCount(0);
  await expect(count(page)).toHaveText("464,837 offers listed");
});

test("the first page speaks Spanish and Catalan", async ({ page }) => {
  await page.goto("/es");
  await expect(count(page)).toHaveText("464.837 ofertas publicadas");
  await expect(how(page)).toContainText("Filtra en tu dispositivo");
  await page.goto("/cat");
  await expect(count(page)).toHaveText("464.837 ofertes publicades");
  await expect(how(page)).toContainText("Desa el teu codi");
});

test("the steps sit side by side from tablet width, with no horizontal scroll", async ({
  page,
}, testInfo) => {
  await page.goto("/en");
  const columns = await how(page)
    .getByRole("list")
    .evaluate(
      (list) => getComputedStyle(list).gridTemplateColumns.split(" ").length,
    );
  expect(columns).toBe(testInfo.project.name === "mobile" ? 1 : 3);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`no accessibility violations on the first page, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/en");
    await expect(count(page)).toHaveText("464,837 offers listed");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
