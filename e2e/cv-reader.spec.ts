import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { serveApi } from "./api-fixtures";

// The CV reader (007-cv-reader) end to end, on mobile, tablet and desktop: a CV chosen in the Filters panel or dropped
// on the page is read in the browser (pdf.js from this site) and ticks the filters; nothing of it leaves the browser.
// The files are src/features/cv-reader/test-fixtures/ (written by scripts/cv-pdfs.mts).

const fixtures = join(process.cwd(), "src/features/cv-reader/test-fixtures");
const fixture = (name: string) => join(fixtures, name);
const CV_LINE = "Naval Architect (graduate)";

const filtersButton = (page: Page) =>
  page.getByRole("button", { name: /^(Filters|Filtros|Filtres)/ });
const cvLine = (page: Page) =>
  page.getByRole("status").filter({
    hasText: /CV|PDF|file|archivo|fitxer|leído|llegit/,
  });

// Every request the page makes, from the moment the test starts.
function requestsOf(page: Page) {
  const seen: { url: string; body: string }[] = [];
  page.on("request", (request) =>
    seen.push({ url: request.url(), body: request.postData() ?? "" }),
  );
  return seen;
}

test.beforeEach(async ({ page }) => {
  await serveApi(page);
});

async function readInPanel(page: Page, file: string) {
  await filtersButton(page).click();
  const input = page.getByLabel(/^(Read my CV|Leer mi CV|Llegeix el meu CV)$/);
  await expect(input).toBeEnabled();
  await input.setInputFiles(fixture(file));
}

test("a PDF CV chosen in the panel ticks its occupations, degrees and languages, and Undo takes them back", async ({
  page,
}) => {
  await page.goto("/en");
  await readInPanel(page, "cv-en.pdf");
  await expect(cvLine(page)).toHaveText(
    /^Ticked from your CV: Engineers: Mechanical.* · degrees: .*Mechanical.*Naval.* · languages: .*English.*\.\s*Undo$/,
  );
  await expect(filtersButton(page)).toHaveText(/Filters · 3/);
  await page.getByRole("button", { name: /^Languages/ }).click();
  await expect(
    page.getByRole("checkbox", { name: "Spanish", exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(cvLine(page)).toHaveText(
    "The ticks from your CV were taken back.",
  );
  await expect(filtersButton(page)).toHaveText(/^Filters$/);
  // Closing the panel searches the choice: the plate is gone from the address again.
  await filtersButton(page).click();
  await expect(page).not.toHaveURL(/p=/);
});

test("a text CV is read too, and its ticks are searched when the panel closes", async ({
  page,
}) => {
  await page.goto("/en");
  await readInPanel(page, "cv-en.txt");
  await expect(cvLine(page)).toHaveText(/^Ticked from your CV:/);
  await filtersButton(page).click();
  await expect(page).toHaveURL(/#.*p=/);
  // With the panel closed, the line stays under the bar.
  await expect(cvLine(page)).toHaveText(/^Ticked from your CV:/);
});

test("a Word file is refused, and a scanned PDF has no text to read", async ({
  page,
}) => {
  await page.goto("/en");
  await readInPanel(page, "cv.docx");
  await expect(cvLine(page)).toHaveText(
    "Only PDF and text files are read; that one was not.",
  );
  await page.getByLabel("Read my CV").setInputFiles(fixture("cv-scanned.pdf"));
  await expect(cvLine(page)).toHaveText(/has no text to read/);
  await page
    .getByLabel("Read my CV")
    .setInputFiles(fixture("cv-protected.pdf"));
  await expect(cvLine(page)).toHaveText(/protected by a password/);
  await expect(filtersButton(page)).toHaveText(/^Filters$/);
});

test("a CV dropped on the page is read, with the hint while it is dragged", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "desktop",
    "dropping files is a desktop gesture",
  );
  await page.goto("/en");
  // The pile is in (the first page's count has landed): a file dropped before is not read, as the button waits for it.
  await expect(page.getByText("464,837", { exact: true })).toBeVisible();
  const text = readFileSync(fixture("cv-en.txt"), "utf8");
  const dataTransfer = await page.evaluateHandle((content) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File([content], "cv.txt", { type: "text/plain" }));
    return transfer;
  }, text);
  await page.dispatchEvent("body", "dragenter", { dataTransfer });
  await expect(
    page.getByText("Drop your CV to read it on this device"),
  ).toBeVisible();
  await page.dispatchEvent("body", "drop", { dataTransfer });
  await expect(
    page.getByText("Drop your CV to read it on this device"),
  ).toBeHidden();
  await expect(cvLine(page)).toHaveText(/^Ticked from your CV:/);
});

test("nothing of the CV leaves the browser, and the titles are asked only once a CV is read", async ({
  page,
}) => {
  const requests = requestsOf(page);
  await page.goto("/en");
  await filtersButton(page).click();
  await expect(page.getByLabel("Read my CV")).toBeEnabled();
  expect(requests.some(({ url }) => url.includes("family-titles"))).toBe(false);
  await page.getByLabel("Read my CV").setInputFiles(fixture("cv-en.pdf"));
  await expect(cvLine(page)).toHaveText(/^Ticked from your CV:/);
  expect(requests.some(({ url }) => url.includes("family-titles"))).toBe(true);
  const carrying = requests.filter(({ url, body }) =>
    [url, body].some(
      (part) =>
        part.includes("cv-en") ||
        part.includes(CV_LINE) ||
        part.includes(encodeURIComponent(CV_LINE)),
    ),
  );
  expect(carrying).toEqual([]);
  // Every request went to this site or to the API, none elsewhere.
  expect(
    requests.filter(
      ({ url }) =>
        !url.startsWith("http://localhost:3100") &&
        !url.startsWith("http://localhost:4000") &&
        !url.startsWith("data:") &&
        !url.startsWith("blob:"),
    ),
  ).toEqual([]);
});

test("the line speaks Spanish and Catalan", async ({ page }) => {
  await page.goto("/es");
  await readInPanel(page, "cv-en.txt");
  await expect(cvLine(page)).toHaveText(
    /^Marcado a partir de tu CV: .* · titulaciones: .* · idiomas: .*Deshacer$/,
  );
  await page.goto("/cat");
  await readInPanel(page, "cv-en.txt");
  await expect(cvLine(page)).toHaveText(/^Marcat a partir del teu CV:/);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`no accessibility violations with the line shown, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/en");
    await readInPanel(page, "cv-en.txt");
    await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
