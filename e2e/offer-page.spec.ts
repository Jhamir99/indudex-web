import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { serveApi } from "./api-fixtures";

// The offer's own page (011-offer-page) end to end, on mobile, tablet and desktop: rendered by the site's server from
// e2e/mock-api.mts (its lookup files are 004's fixture offers, with one offer gone).

const OFFER = "_-QJ2TGg";
const GONE = "Zz9_gone";

test.beforeEach(async ({ page }) => {
  await serveApi(page);
});

test("an offer is in the server's HTML, titled and previewed, with a search for similar offers", async ({
  page,
  request,
}) => {
  const html = await (await request.get(`/es/offer/${OFFER}`)).text();
  expect(html).toContain("Montador mecánico");
  expect(html).toContain(
    `<meta property="og:url" content="https://indudex.com/es/offer/${OFFER}"`,
  );
  await page.goto(`/es/offer/${OFFER}`);
  await expect(page).toHaveTitle("Montador mecánico · Talentus · Indudex");
  await expect(
    page.getByRole("heading", { level: 3, name: "Montador mecánico" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ver ofertas parecidas" }).click();
  await expect(page).toHaveURL(/\/es#p=/);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/es/offer/${OFFER}`);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("an offer gone says so and leads to offers like it; an unknown id says it is not found", async ({
  page,
}) => {
  await page.goto(`/en/offer/${GONE}`);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "This offer is no longer listed",
    }),
  ).toBeVisible();
  await expect(page.getByText("“Soldador TIG”")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "See similar offers" }),
  ).toHaveAttribute("href", /^\/en#p=/);
  await page.goto("/cat/offer/Ab3_x9Zq");
  await expect(
    page.getByRole("heading", { level: 1, name: "Oferta no trobada" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Oferta no trobada · Indudex");
});

for (const colorScheme of ["light", "dark"] as const)
  test(`no accessibility violations on the offer's page, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    for (const id of [OFFER, GONE]) {
      await page.goto(`/en/offer/${id}`);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect([id, results.violations]).toEqual([id, []]);
    }
  });
