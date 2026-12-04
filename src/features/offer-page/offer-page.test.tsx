import { screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import es from "@messages/es.json";
import { renderInSpanish } from "./test-render";
import { offerMetadata } from "./offer-metadata";
import { OfferPage } from "./offer-page";
import { type OfferRead, readOfferFrom } from "./read-offer";
import { fixtureOffer, GONE_ID, testFiles } from "./test-pile";

// The page and its metadata, in Spanish (spec FR-2 to FR-5).

vi.mock("next-intl/server", () => ({
  getTranslations: async ({
    locale,
    namespace,
  }: {
    locale: "es";
    namespace: "OfferPage";
  }) => createTranslator({ locale, messages: es, namespace }),
}));

describe("OfferPage", () => {
  it("draws the offer's card, a search for similar offers and the way back", async () => {
    renderInSpanish(
      <OfferPage read={await readOfferFrom(fixtureOffer.id, testFiles())} />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Una oferta",
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      "Montador mecánico",
    );
    expect(
      screen.getByRole("link", { name: "Ver ofertas parecidas" }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/es\/?#p=/));
    expect(
      screen.getByRole("link", { name: "Buscar todas las ofertas" }),
    ).toHaveAttribute("href", "/es");
  });

  it("says an offer has gone, names it, and links to offers like it", async () => {
    renderInSpanish(
      <OfferPage read={await readOfferFrom(GONE_ID, testFiles())} />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Esta oferta ya no está publicada",
    );
    expect(
      screen.getByText("«Soldador TIG» se cubrió o su fuente la retiró."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver ofertas parecidas" }),
    ).toBeInTheDocument();
  });

  it("says an unknown id and a failed read, with only the way back", () => {
    for (const [read, heading] of [
      [{ kind: "unknown" }, "Oferta no encontrada"],
      [{ kind: "failed" }, "No se pudo leer la oferta"],
    ] as const) {
      const { unmount } = renderInSpanish(<OfferPage read={read} />);
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
        heading,
      );
      expect(
        screen.queryByRole("link", { name: "Ver ofertas parecidas" }),
      ).toBeNull();
      expect(
        screen.getByRole("link", { name: "Buscar todas las ofertas" }),
      ).toBeInTheDocument();
      unmount();
    }
  });
});

describe("offerMetadata", () => {
  it("titles the page with the offer in the page's language and its employer, previewed with its address", async () => {
    vi.stubEnv("SITE_URL", "https://example.org");
    const meta = await offerMetadata(
      await readOfferFrom(fixtureOffer.id, testFiles()),
      "es",
      fixtureOffer.id,
    );
    expect(meta).toMatchObject({
      title: "Montador mecánico · Talentus · Indudex",
      description: "Talentus · Beveren-Kruibeke-Zwijndrecht",
      openGraph: {
        title: "Montador mecánico · Talentus",
        url: `https://example.org/es/offer/${fixtureOffer.id}`,
        siteName: "Indudex",
      },
    });
    expect(meta.robots).toBeUndefined();
    vi.unstubAllEnvs();
  });

  it("keeps a page with no offer out of search engines", async () => {
    for (const [read, title] of [
      [
        { kind: "gone", gone: { t: "x", f: ["7212"], cc: "es" }, similar: "" },
        "Oferta ya no publicada · Indudex",
      ],
      [{ kind: "unknown" }, "Oferta no encontrada · Indudex"],
      [{ kind: "failed" }, "Una oferta · Indudex"],
    ] as const)
      expect(await offerMetadata(read as OfferRead, "es", "x")).toEqual({
        title,
        robots: { index: false },
      });
  });
});
