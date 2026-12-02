import { expect, test } from "@playwright/test";

// The plate travels in the address after `#`; the same plate works in every
// language (003-plate FR-6 and "same in every locale"). The page does not
// decode it yet (004, 005): here it only has to survive a change of language.

// The legacy's "typical" profile, as its own encoder writes it.
const PLATE =
  "BgcIAAAAAQAAAAAAWgMAAIEAAAADAAMKAhBtb29yaW5nIGVuZ2luZWVyD25hdmFsIGFyY2hpdGVjdAIBAAEIZHJlZGdpbmcCLTEBFkJpbGJhbywgQmFzcXVlIENvdW50cnkQ5v7bAwDrOw";

test("the plate and the other parts after # survive a change of language", async ({
  page,
}) => {
  await page.goto(`/es#p=${PLATE}&q=x`);

  await page.getByRole("button", { name: "Idioma: ES" }).click();
  await page
    .getByRole("menu")
    .getByRole("menuitem", { name: "Català" })
    .click();

  await expect(page).toHaveURL(`/cat#p=${PLATE}&q=x`);
  await expect(page.locator("html")).toHaveAttribute("lang", "ca");
});

test("an address with a plate opens in every language", async ({ page }) => {
  for (const prefix of ["en", "es", "cat"]) {
    const response = await page.goto(`/${prefix}#p=${PLATE}`);

    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).hash).toBe(`#p=${PLATE}`);
  }
});
