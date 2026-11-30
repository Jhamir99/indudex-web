import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import { NavLink } from "./nav-link";

// No App Router in jsdom: the page being read is /en/directory.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/en/directory",
}));

function renderLink(href: string) {
  render(
    <NextIntlClientProvider locale="en" messages={{}}>
      <NavLink href={href}>Page</NavLink>
    </NextIntlClientProvider>,
  );
  return screen.getByRole("link", { name: "Page" });
}

describe("NavLink", () => {
  it("marks the link of the page being shown", () => {
    const link = renderLink("/directory");

    expect(link).toHaveAttribute("href", "/en/directory");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  it("does not mark the links of other pages", () => {
    expect(renderLink("/about/privacy")).not.toHaveAttribute("aria-current");
  });
});
