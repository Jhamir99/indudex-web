import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../../../messages/en.json";
import { ThemeButton } from "./theme-button";
import { ThemeProvider } from "./theme-provider";

// jsdom has no matchMedia; next-themes asks it for the system's setting.
function systemPrefersDark(dark: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: dark && query === "(prefers-color-scheme: dark)",
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  );
}

function renderButton() {
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <ThemeProvider>
        <ThemeButton />
      </ThemeProvider>
    </NextIntlClientProvider>,
  );
  return screen.getByRole("button", { name: "Dark mode" });
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ThemeButton", () => {
  it("follows the system until the visitor chooses", () => {
    systemPrefersDark(true);
    const button = renderButton();

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveClass("dark");
  });

  it("switches the theme and keeps the choice on the device", async () => {
    systemPrefersDark(false);
    const button = renderButton();
    expect(button).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("dark");

    await userEvent.click(button);

    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(document.documentElement).toHaveClass("light");
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("has a title saying what it does", () => {
    systemPrefersDark(false);

    expect(renderButton()).toHaveAttribute("title", "Light or dark");
  });
});
