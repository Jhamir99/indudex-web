import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The frame every page shares (features/002-site-shell). Each test runs on the
// mobile, tablet and desktop projects; the ones about widths set their own.

const nav = (page: Page) =>
  page.getByRole("navigation", { name: /Site|Sitio|Lloc/ });

test.describe("brand", () => {
  for (const [path, first] of [
    ["/en", "/en"],
    ["/es", "/es"],
    ["/cat", "/cat"],
    ["/es/no-existe", "/es"],
  ]) {
    test(`links ${path} to its language's first page`, async ({ page }) => {
      await page.goto(path);

      await expect(
        nav(page).getByRole("link", { name: "Indudex" }),
      ).toHaveAttribute("href", first);
    });
  }
});

test.describe("menu", () => {
  for (const width of [320, 375, 768, 1280]) {
    test(`fits one line at ${width} px, with no horizontal scroll`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/cat");

      const layout = await nav(page).evaluate((element) => {
        const middles = [...element.children]
          .map((child) => child.getBoundingClientRect())
          .filter((box) => box.width > 0)
          .map((box) => box.top + box.height / 2);
        return {
          spread: Math.max(...middles) - Math.min(...middles),
          scrolls: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
      expect(layout.spread).toBeLessThan(4);
      expect(layout.scrolls).toBe(false);
    });
  }

  test("hides the logo under 360 px", async ({ page }) => {
    const logo = nav(page).locator("svg").first();

    await page.setViewportSize({ width: 359, height: 700 });
    await page.goto("/en");
    await expect(logo).toBeHidden();

    await page.setViewportSize({ width: 360, height: 700 });
    await expect(logo).toBeVisible();
  });
});

test.describe("skip link", () => {
  test("is the first thing a keyboard reaches and moves the focus to the content, keeping the #", async ({
    page,
  }) => {
    await page.goto("/es#abc");
    await page.keyboard.press("Tab");

    const skip = page.getByRole("link", { name: "Ir al contenido" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await page.keyboard.press("Enter");

    await expect(page.getByRole("main")).toBeFocused();
    expect(new URL(page.url()).hash).toBe("#abc");
  });
});

test.describe("language menu", () => {
  test("opens the same page in another language, keeping the #", async ({
    page,
  }) => {
    await page.goto("/es/no-existe#abc");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Esa página no existe.",
    );

    await page.getByRole("button", { name: "Idioma: ES" }).click();
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitem")).toHaveText([
      "Català",
      "English",
      "Español",
    ]);
    await menu.getByRole("menuitem", { name: "Català" }).click();

    await expect(page).toHaveURL(/\/cat\/no-existe#abc$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ca");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Aquesta pàgina no existeix.",
    );
  });

  test("closes on Escape", async ({ page }) => {
    await page.goto("/en");
    await page.getByRole("button", { name: "Language: EN" }).click();
    await expect(page.getByRole("menu")).toBeVisible();

    await page.keyboard.press("Escape");

    await expect(page.getByRole("menu")).toBeHidden();
  });
});

test.describe("theme", () => {
  test("follows the system until the visitor chooses", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/en");
    const html = page.locator("html");
    await expect(html).toHaveClass(/\bdark\b/);

    await page.emulateMedia({ colorScheme: "light" });

    await expect(html).toHaveClass(/\blight\b/);
  });

  test("keeps the visitor's choice on later visits, set before the page is drawn", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/en");
    const button = page.getByRole("button", { name: "Dark mode" });
    await expect(button).toHaveAttribute("aria-pressed", "false");

    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");

    // The class <html> carries when the document is parsed, before React runs.
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        (window as Window & { classAtParse?: string }).classAtParse =
          document.documentElement.className;
      });
    });
    await page.reload();

    const classAtParse = await page.evaluate(
      () => (window as Window & { classAtParse?: string }).classAtParse,
    );
    expect(classAtParse).toMatch(/\bdark\b/);
    await expect(button).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("not-found page", () => {
  test("answers 404 in the address's language, with the way back", async ({
    page,
  }) => {
    const response = await page.goto("/es/no-existe");

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Esa página no existe.",
    );
    await expect(page).toHaveTitle("No encontrada · Indudex");
    await expect(
      page.getByRole("link", { name: "Volver al buscador" }),
    ).toHaveAttribute("href", "/es");
  });
});

test.describe("accessibility", () => {
  for (const colorScheme of ["light", "dark"] as const) {
    for (const path of ["/en", "/es/no-existe"]) {
      test(`${path} has no violations in ${colorScheme}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();

        expect(results.violations).toEqual([]);
      });
    }
  }
});
