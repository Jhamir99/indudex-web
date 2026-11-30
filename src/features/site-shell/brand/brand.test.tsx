import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider, type Locale } from "next-intl";
import { describe, expect, it } from "vitest";
import { Brand } from "./brand";

function renderBrand(locale: Locale) {
  render(
    <NextIntlClientProvider locale={locale} messages={{}}>
      <Brand />
    </NextIntlClientProvider>,
  );
  return screen.getByRole("link", { name: "Indudex" });
}

describe("Brand", () => {
  it.each([
    ["en", "/en"],
    ["es", "/es"],
    ["ca", "/cat"],
  ] as const)("links %s to its first page, %s", (locale, path) => {
    expect(renderBrand(locale)).toHaveAttribute("href", path);
  });

  it("hides the logo from screen readers, which read the name", () => {
    const link = renderBrand("en");

    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
