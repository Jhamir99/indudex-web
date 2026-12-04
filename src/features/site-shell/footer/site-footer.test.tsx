import { render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import es from "@messages/es.json";
import { navItems } from "../header/nav-items";
import { SiteFooter } from "./site-footer";

// The footer and the menu's links (009 FR-7). No App Router in jsdom: the page being read is /es/about/sources.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/es/about/sources",
}));

describe("the footer", () => {
  it("links the four about pages in the page's language, the current one marked", () => {
    render(
      <NextIntlClientProvider locale="es" messages={es}>
        <SiteFooter />
      </NextIntlClientProvider>,
    );
    const nav = screen.getByRole("navigation", { name: "Sobre este sitio" });
    const links = within(nav).getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Privacidad", "/es/about/privacy"],
      ["Fuentes", "/es/about/sources"],
      ["Contacto", "/es/about/contact"],
      ["Nuestro bot", "/es/about/our-bot"],
    ]);
    expect(within(nav).getByRole("link", { name: "Fuentes" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("the menu's links", () => {
  it("are the legacy's: the Index first and Contact always, Privacy and Sources from desktop width", () => {
    expect(navItems).toEqual([
      { href: "/directory", label: "index" },
      { href: "/about/privacy", label: "privacy", wide: true },
      { href: "/about/sources", label: "sources", wide: true },
      { href: "/about/contact", label: "contact" },
    ]);
  });
});
