import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PrivacyPage } from "./privacy-page";
import { renderIn } from "./test-render";

// The privacy page (spec FR-2), in Spanish.

describe("the privacy page", () => {
  it("says what happens to the CV, the code, the cookies and the marks", () => {
    renderIn("es", <PrivacyPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Privacidad" }),
    ).toBeInTheDocument();
    for (const said of [
      "Tu CV se lee en tu navegador. No se sube ni se guarda.",
      /cf_clearance/,
      /durante 90 días/,
      /propio servidor de Indudex a través de Cloudflare/,
      /El Índice muestra los nombres de los empleadores/,
    ])
      expect(screen.getByText(said)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "registros de acceso" }),
    ).toHaveAttribute(
      "href",
      "https://www.cloudflare.com/es-es/privacypolicy/",
    );
    expect(
      screen.getByRole("link", { name: "contact@indudex.com" }),
    ).toHaveAttribute("href", "mailto:contact@indudex.com");
  });

  it("forgets every mark in this browser, and says so", () => {
    localStorage.setItem("indudex:seen", JSON.stringify([["a", 20000]]));
    sessionStorage.setItem("indudex:opened", JSON.stringify(["b"]));
    renderIn("es", <PrivacyPage />);
    expect(screen.getByRole("status")).toHaveTextContent("");
    fireEvent.click(screen.getByRole("button", { name: "Olvidar lo visto" }));
    expect(screen.getByRole("status")).toHaveTextContent("Olvidado.");
    expect(localStorage.getItem("indudex:seen")).toBeNull();
    expect(sessionStorage.getItem("indudex:opened")).toBeNull();
  });
});
