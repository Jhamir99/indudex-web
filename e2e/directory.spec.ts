import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import catalogueIds from "../src/shared/plate/test-fixtures/catalogue-ids.json";
import { encodePlate } from "../src/shared/plate/codec";
import { serveApi } from "./api-fixtures";

// The Index (010-company-directory) end to end, on mobile, tablet and desktop, indudex-api answered from 004's pile and
// the directory's real slice (src/features/directory/test-fixtures/).

const status = (page: Page) => page.getByRole("status").first();
const search = (page: Page) =>
  page.getByRole("searchbox", { name: /^(Search|Buscar|Cerca)$/ });
const companiesLoaded = async (page: Page) =>
  expect(status(page)).toHaveText(/^642 employers · 219 with offers today$/);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await serveApi(page);
});

test("the countries with offers today, each opening its search", async ({
  page,
}) => {
  await page.goto("/en/directory");
  await expect(page).toHaveTitle("Index · Indudex");
  await expect(status(page)).toHaveText(/^\d+ countries$/);
  await page.getByRole("link", { name: "Belgium", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/?#p=/);
});

test("the companies: search, order and a place, kept in the address", async ({
  page,
}) => {
  await page.goto("/en/directory#companies");
  await companiesLoaded(page);
  await expect(
    page.getByRole("list").first().getByRole("listitem"),
  ).toHaveCount(200);
  await search(page).fill("Sander");
  await expect(page.getByRole("button", { name: /^Sander/ })).toBeVisible();
  await search(page).fill("");
  await page.getByRole("button", { name: "A to Z" }).click();
  await page.getByRole("button", { name: /^Places/ }).click();
  await page.getByRole("checkbox", { name: "Norway" }).click();
  await expect(page).toHaveURL(/#companies\/no$/);
  await expect(status(page)).toHaveText(/employers in Norway/);
});

test("Show more as the visitor scrolls", async ({ page }) => {
  await page.goto("/en/directory#companies");
  await companiesLoaded(page);
  await page
    .getByRole("button", { name: /^Show more/ })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("list").first().getByRole("listitem"),
  ).toHaveCount(400);
});

test("a company's panel, opened and closed by the keyboard", async ({
  page,
}) => {
  await page.goto("/en/directory#companies");
  await companiesLoaded(page);
  await search(page).fill("Sander");
  const row = page.getByRole("button", { name: /^Sander/ });
  await row.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Sander" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Sander" })).toBeFocused();
  await expect(dialog).toContainText("130 offers");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(row).toBeFocused();
});

test("an offer's employer opens its panel in the Index", async ({ page }) => {
  const plate = encodePlate(
    { families: ["7233"], countries: ["be"] },
    catalogueIds.ids,
  );
  await page.goto(`/en#p=${plate}`);
  const link = page.locator('a[href*="/directory#employer/"]').first();
  await expect(link).toBeVisible();
  const name = (await link.textContent()) ?? "";
  await link.click();
  await expect(page).toHaveURL(/\/en\/directory#employer\//);
  await expect(
    search(page).or(page.getByRole("dialog", { name })),
  ).toBeVisible();
});

test("the Index speaks Spanish and Catalan", async ({ page }) => {
  await page.goto("/es/directory#companies");
  await expect(status(page)).toHaveText(/^642 empresas · 219 con ofertas hoy$/);
  await page.goto("/cat/directory");
  await expect(
    page.getByRole("heading", { level: 1, name: "Índex" }),
  ).toBeVisible();
});

test("no horizontal scroll at 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/en/directory#companies");
  await companiesLoaded(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
});

for (const colorScheme of ["light", "dark"] as const)
  test(`no accessibility violations with a panel open, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/en/directory#companies");
    await companiesLoaded(page);
    await search(page).fill("Sander");
    await page.getByRole("button", { name: /^Sander/ }).click();
    await expect(page.getByRole("dialog", { name: "Sander" })).toBeVisible();
    // The panel fades in: measured once its animations have ended, as a visitor reads it.
    await page.waitForFunction(() =>
      document
        .getAnimations()
        .every((animation) => animation.playState !== "running"),
    );
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
