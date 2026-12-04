import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import catalogueIds from "../src/shared/plate/test-fixtures/catalogue-ids.json";
import { encodePlate } from "../src/shared/plate/codec";
import { serveApi } from "./api-fixtures";

// The results (006-results) end to end, on mobile, tablet and desktop, indudex-api answered from 004's fixtures.

// Family 7233 in Belgium: one real part of the pile (500 offers) answers it.
const belgium = encodePlate(
  { families: ["7233"], countries: ["be"] },
  catalogueIds.ids,
);
const cards = (page: Page) => page.getByRole("heading", { level: 3 });

test.beforeEach(async ({ page }) => {
  // The device's share menu would open a dialog of the system's: the copy is what is checked.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await serveApi(page);
});

test("a search lists its offers as cards, forty at first and more as the visitor scrolls", async ({
  page,
}) => {
  await page.goto(`/en#p=${belgium}`);
  await expect(cards(page)).toHaveCount(40);
  await expect(page.getByText(/^via /).first()).toBeVisible();
  await page
    .getByRole("button", { name: /^Show more/ })
    .scrollIntoViewIfNeeded();
  await expect(cards(page)).toHaveCount(80);
  await expect(page.getByText(/^Offers updated/)).toBeVisible();
});

test("a card opens its details by Details and by a click on the card", async ({
  page,
}) => {
  await page.goto(`/en#p=${belgium}`);
  const card = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: /^Details: / }) })
    .first();
  const details = card.getByRole("button", { name: /^Details: / });
  await details.click();
  await expect(details).toHaveAttribute("aria-expanded", "true");
  // Its padding: on the card, not on any of its links or controls.
  await card.click({ position: { x: 4, y: 4 } });
  await expect(details).toHaveAttribute("aria-expanded", "false");
});

test("Share copies the offer's own page, which shows that offer", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "clipboard permissions are Chromium's");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(`/en#p=${belgium}`);
  const title = await cards(page).first().getByRole("link").textContent();
  await page
    .getByRole("button", { name: /^Share this offer/ })
    .first()
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Link copied" }),
  ).toBeAttached();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^http:\/\/localhost:3100\/en\/offer\/[\w-]{8}$/);
  await page.goto(copied);
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(title ?? "");
});

test("an offer whose page was opened is drawn as viewed, after a reload too", async ({
  page,
}) => {
  await page.goto(`/en#p=${belgium}`);
  const first = cards(page).first().getByRole("link");
  const name = await first.textContent();
  const popup = page.waitForEvent("popup");
  await first.click();
  await (await popup).close();
  await page.reload();
  const card = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: name ?? "" }) })
    .first();
  await expect(card.getByText("Viewed")).toBeVisible();
});

test("no results say which filter left the offers out, and dbg says why each was", async ({
  page,
}) => {
  // A role word no title holds: every offer is left out by its title.
  const nowhere = encodePlate(
    { families: ["7233"], countries: ["be"], roles: ["zzqxw"] },
    catalogueIds.ids,
  );
  await page.goto(`/en#p=${nowhere}&dbg=1`);
  await expect(
    page.getByRole("heading", { name: /^0 of .* offers match$/ }),
  ).toBeVisible();
  await expect(page.getByText("left out by their title")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /^Dropped offers/ }),
  ).toBeVisible();
});

test("the cards speak Spanish and Catalan", async ({ page }) => {
  await page.goto(`/es#p=${belgium}`);
  await expect(page.getByText(/^vía /).first()).toBeVisible();
  await expect(page.getByText(/^Ofertas actualizadas/)).toBeVisible();
  await page.goto(`/cat#p=${belgium}`);
  await expect(page.getByText(/^Ofertes actualitzades/)).toBeVisible();
});

test("no horizontal scroll at 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/en#p=${belgium}`);
  await expect(cards(page).first()).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    ),
  ).toBe(false);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`no accessibility violations with a card's details open, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto(`/en#p=${belgium}`);
    await page
      .getByRole("button", { name: /^Details: / })
      .first()
      .click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
