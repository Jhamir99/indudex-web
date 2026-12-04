import { createPublicKey, verify } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import catalogueIds from "../src/shared/plate/test-fixtures/catalogue-ids.json";
import { encodePlate } from "../src/shared/plate/codec";
import { serveApi } from "./api-fixtures";

// The about pages (009-about) end to end, on mobile, tablet and desktop. The sources page is built from
// e2e/mock-api.mts (the site's server asks it); the key directory signs with RFC 8037's example key, which
// playwright.config.ts gives the server as BOT_SIGNING_KEY.

const PAGES = [
  { path: "privacy", title: "Privacy · Indudex", heading: "Privacy" },
  { path: "sources", title: "Sources · Indudex", heading: "Sources" },
  { path: "contact", title: "Contact · Indudex", heading: "Contact" },
  { path: "our-bot", title: "IndudexBot · Indudex", heading: "Our bot" },
] as const;
// RFC 8037's example key's public half (appendix A.1).
const PUBLIC_X = "11qYAYKxCrfVS_7TyWQHOg7hcvPapiMlrwIaaPcHURo";
const belgium = encodePlate(
  { families: ["7233"], countries: ["be"] },
  catalogueIds.ids,
);
const footer = (page: Page) =>
  page.getByRole("navigation", { name: "About this site" });

test.beforeEach(async ({ page }) => {
  await serveApi(page);
});

for (const { path, title, heading } of PAGES)
  test(`/en/about/${path} has its title and heading, and no horizontal scroll at 360 px`, async ({
    page,
  }) => {
    await page.goto(`/en/about/${path}`);
    await expect(page).toHaveTitle(title);
    await expect(
      page.getByRole("heading", { level: 1, name: heading }),
    ).toBeVisible();
    await page.setViewportSize({ width: 360, height: 740 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      ),
    ).toBe(false);
  });

test("the pages speak Spanish and Catalan", async ({ page }) => {
  await page.goto("/es/about/privacy");
  await expect(
    page.getByRole("heading", { level: 1, name: "Privacidad" }),
  ).toBeVisible();
  await page.goto("/cat/about/our-bot");
  await expect(
    page.getByRole("heading", { level: 1, name: "El nostre bot" }),
  ).toBeVisible();
});

test("the address the crawler's User-Agent names leads to the bot page", async ({
  page,
}) => {
  await page.goto("/about/our-bot");
  await expect(page).toHaveURL(/\/(en|es|cat)\/about\/our-bot$/);
  await expect(page.getByText(/IndudexBot\/1\.0/)).toBeVisible();
});

test("the sources' table is in the HTML the server sends", async ({
  request,
  page,
}) => {
  const html = await (await request.get("/en/about/sources")).text();
  expect(html).toMatch(/<td[^>]*><a[^>]*>Ashby Job Board API<\/a><\/td>/);
  expect(html).toContain("GeoNames");
  // The words for no pile travel with the page's messages; the page must not show them.
  await page.goto("/en/about/sources");
  await expect(page.getByText("The pile is not published yet.")).toHaveCount(0);
  await expect(page.getByText(/^464,837 offers, rebuilt /)).toBeVisible();
});

test("Forget what I have seen leaves no card drawn as viewed", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await page.goto(`/en#p=${belgium}`);
  const first = page
    .getByRole("heading", { level: 3 })
    .first()
    .getByRole("link");
  const name = (await first.textContent()) ?? "";
  const popup = page.waitForEvent("popup");
  await first.click();
  await (await popup).close();
  const card = () =>
    page
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name }) })
      .first();
  await expect(card().getByText("Viewed")).toBeVisible();
  await page.goto("/en/about/privacy");
  await page.getByRole("button", { name: "Forget what I have seen" }).click();
  await expect(page.getByRole("status")).toHaveText("Forgotten.");
  await page.goto(`/en#p=${belgium}`);
  await expect(card()).toBeVisible();
  await expect(card().getByText("Viewed")).toHaveCount(0);
});

test("the header links Contact at every width, Privacy and Sources from desktop, and the footer all four", async ({
  page,
}, testInfo) => {
  await page.goto("/en");
  const menu = page.getByRole("navigation", { name: "Site", exact: true });
  await expect(menu.getByRole("link", { name: "Contact" })).toBeVisible();
  const wide = testInfo.project.name !== "mobile";
  for (const name of ["Privacy", "Sources"])
    await expect(menu.getByRole("link", { name })).toBeVisible({
      visible: wide,
    });
  await expect(footer(page).getByRole("link")).toHaveText([
    "Privacy",
    "Sources",
    "Contact",
    "Our bot",
  ]);
  await footer(page).getByRole("link", { name: "Our bot" }).click();
  await expect(page).toHaveURL(/\/en\/about\/our-bot$/);
  await expect(
    footer(page).getByRole("link", { name: "Our bot" }),
  ).toHaveAttribute("aria-current", "page");
});

test("the key directory answers the bot's public key, signed now for this site", async ({
  request,
}) => {
  const answer = await request.get(
    "/.well-known/http-message-signatures-directory",
  );
  expect(answer.status()).toBe(200);
  expect(answer.headers()["content-type"]).toBe(
    "application/http-message-signatures-directory+json",
  );
  const body = await answer.json();
  expect(body.keys[0]).toMatchObject({
    kty: "OKP",
    crv: "Ed25519",
    x: PUBLIC_X,
  });
  const input = answer.headers()["signature-input"]!.replace(/^binding0=/, "");
  const created = Number(/created=(\d+)/.exec(input)?.[1]);
  expect(Math.abs(created - Date.now() / 1000)).toBeLessThan(60);
  const signature = answer
    .headers()
    ["signature"]!.replace(/^binding0=:|:$/g, "");
  const base = `"@authority";req: localhost:3100\n"@signature-params": ${input}`;
  const key = createPublicKey({
    key: { kty: "OKP", crv: "Ed25519", x: PUBLIC_X },
    format: "jwk",
  });
  expect(
    verify(null, Buffer.from(base), key, Buffer.from(signature, "base64")),
  ).toBe(true);
});

for (const colorScheme of ["light", "dark"] as const)
  test(`no accessibility violations on the about pages, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    for (const { path } of PAGES) {
      await page.goto(`/en/about/${path}`);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect([path, results.violations]).toEqual([path, []]);
    }
  });
