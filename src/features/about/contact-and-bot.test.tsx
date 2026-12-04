import { screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "@messages/en.json";
import { asReferences, ContactPage } from "./contact-page";
import { OurBotPage } from "./our-bot-page";
import { BOT_USER_AGENT, CONTACT } from "./site-facts";
import { renderIn } from "./test-render";

// Contact and our bot (spec FR-4, FR-5).

describe("what the crawler says of itself", () => {
  it("is indudex-scrapper's User-Agent, word for word", () => {
    expect(BOT_USER_AGENT).toBe(
      "Mozilla/5.0 (compatible; IndudexBot/1.0; +https://indudex.com/about/our-bot)",
    );
    expect(CONTACT).toBe("contact@indudex.com");
  });
});

describe("the contact page", () => {
  it("shows the address as a mail link", () => {
    renderIn("es", <ContactPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Contacto" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "contact@indudex.com" }),
    ).toHaveAttribute("href", "mailto:contact@indudex.com");
    expect(
      screen.getByText(
        "Para quitar tu nombre del Índice, escribe con el nombre tal como aparece.",
      ),
    ).toBeInTheDocument();
  });

  it("never writes the address in plain letters in its HTML", () => {
    const html = renderToString(
      <NextIntlClientProvider locale="en" messages={en}>
        <ContactPage />
      </NextIntlClientProvider>,
    );
    expect(html).not.toContain("contact@indudex.com");
    expect(html).toContain(asReferences("contact@indudex.com"));
  });
});

describe("the bot page", () => {
  it("says its User-Agent, how to keep it out, and where its keys are, in Catalan", () => {
    renderIn("ca", <OurBotPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "El nostre bot" }),
    ).toBeInTheDocument();
    expect(screen.getByText(BOT_USER_AGENT)).toBeInTheDocument();
    const out = screen
      .getByRole("heading", { name: "Deixa'l fora" })
      .closest("section") as HTMLElement;
    expect(within(out).getByText(/User-agent: IndudexBot/)).toHaveTextContent(
      "User-agent: IndudexBot Disallow: /",
    );
    expect(
      screen.getByRole("link", { name: "seu directori de claus" }),
    ).toHaveAttribute("href", "/.well-known/http-message-signatures-directory");
    expect(screen.getByText(/entrenar models d'IA/)).toBeInTheDocument();
  });
});
