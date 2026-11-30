import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import messages from "../../../../messages/es.json";
import { LanguageMenu } from "./language-menu";

// No App Router in jsdom: the page being read is /es/some-page.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/es/some-page",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

function renderMenu() {
  render(
    <NextIntlClientProvider locale="es" messages={messages}>
      <LanguageMenu />
    </NextIntlClientProvider>,
  );
  return screen.getByRole("button", { name: "Idioma: ES" });
}

async function openMenu() {
  await userEvent.click(renderMenu());
  // Base UI mounts the menu after the click's event loop turn.
  return screen.findByRole("menu");
}

afterEach(() => {
  history.replaceState(null, "", window.location.pathname);
});

describe("LanguageMenu", () => {
  it("shows the current language's code in the closed menu", () => {
    const trigger = renderMenu();

    expect(trigger).toHaveTextContent("ES");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("lists every language by its own name, alphabetically", async () => {
    const menu = await openMenu();

    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Català", "English", "Español"]);
  });

  it("marks the current language and does not link it", async () => {
    const menu = await openMenu();
    const current = within(menu).getByRole("menuitem", { name: "Español" });

    expect(current).toHaveAttribute("aria-current", "true");
    expect(current.tagName).not.toBe("A");
  });

  it("links the other languages to the same page", async () => {
    const menu = await openMenu();

    expect(
      within(menu).getByRole("menuitem", { name: "Català" }),
    ).toHaveAttribute("href", "/cat/some-page");
    expect(
      within(menu).getByRole("menuitem", { name: "English" }),
    ).toHaveAttribute("href", "/en/some-page");
  });

  it("keeps the part of the address after #", async () => {
    history.replaceState(null, "", "#abc");
    const menu = await openMenu();

    expect(
      within(menu).getByRole("menuitem", { name: "Català" }),
    ).toHaveAttribute("href", "/cat/some-page#abc");

    await act(async () => {
      window.location.hash = "#xyz";
      await new Promise((resolve) =>
        window.addEventListener("hashchange", resolve, { once: true }),
      );
    });

    expect(
      within(menu).getByRole("menuitem", { name: "Català" }),
    ).toHaveAttribute("href", "/cat/some-page#xyz");
  });

  it("says which language each link leads to", async () => {
    const menu = await openMenu();
    const catalan = within(menu).getByRole("menuitem", { name: "Català" });

    expect(catalan).toHaveAttribute("lang", "ca");
    expect(catalan).toHaveAttribute("hreflang", "ca");
  });

  it("closes on Escape", async () => {
    await openMenu();

    await userEvent.keyboard("{Escape}");

    await waitFor(() =>
      expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
    );
  });
});
