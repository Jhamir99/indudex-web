import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LoadedPile } from "@/features/offer-pile";
import { forgetLoadedMarks, markSeen } from "../marks/marks";
import { offer, realIndex } from "../test-offers";
import { renderIn } from "../test-render";
import { OfferCard } from "./offer-card";

const degrees = JSON.parse(
  readFileSync(
    join(
      import.meta.dirname,
      "../../offer-pile/test-fixtures/catalogues/degrees.json",
    ),
    "utf8",
  ),
) as LoadedPile["catalogues"]["degrees"];
const pile = { index: realIndex(), catalogues: { degrees } } as Pick<
  LoadedPile,
  "index" | "catalogues"
>;
const NOW = Date.parse("2026-12-03T12:00:00Z");

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  forgetLoadedMarks(() => NOW);
});
afterEach(() => vi.restoreAllMocks());

const detailed = offer({
  lg: ["de", "en"],
  dg: ["mechanical"],
  x: "2026-12-20",
  tk: ["sap", "lean"],
});
const card = (o = detailed) =>
  renderIn(
    "es",
    <ul>
      <OfferCard offer={o} locale="es" pile={pile} />
    </ul>,
  );

describe("a card's details (FR-6)", () => {
  it("opens by Details and by a click on the card, not by a click on its link", () => {
    card();
    const details = screen.getByRole("button", {
      name: "Detalles: Técnico de mantenimiento",
    });
    expect(details).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(details);
    expect(details).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Idiomas")).toBeInTheDocument();
    expect(screen.getByText("alemán")).toBeInTheDocument();
    expect(screen.getByText("Mecánica")).toBeInTheDocument();
    expect(screen.getByText("SAP")).toBeInTheDocument();
    expect(screen.getByText("20 de diciembre")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("listitem")[0] as HTMLElement, {
      detail: 1,
    });
    expect(details).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(
      screen.getByRole("link", { name: "Técnico de mantenimiento" }),
    );
    expect(details).toHaveAttribute("aria-expanded", "false");
  });

  it("has no Details for an offer with nothing more, and keeps an open card open for the tab", () => {
    const { unmount } = card(offer({}));
    expect(screen.queryByRole("button", { name: /^Detalles/ })).toBeNull();
    unmount();
    const first = card();
    fireEvent.click(screen.getByRole("button", { name: /^Detalles/ }));
    first.unmount();
    card();
    expect(screen.getByRole("button", { name: /^Detalles/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });
});

describe("Share (FR-7; 011: the offer's page on this site)", () => {
  it("uses the device's share menu when there is one", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share });
    card();
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", {
          name: "Compartir esta oferta: Técnico de mantenimiento",
        }),
      ),
    );
    expect(share).toHaveBeenCalledWith({
      title: "Técnico de mantenimiento",
      text: "Técnico de mantenimiento · Acme · Vic",
      url: "http://localhost:3000/es/offer/o1",
    });
    Object.assign(navigator, { share: undefined });
  });

  it("copies the link where there is none, and says so; or says it could not", async () => {
    Object.assign(navigator, {
      share: undefined,
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    card();
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: /^Compartir/ })),
    );
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      "http://localhost:3000/es/offer/o1",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Enlace copiado");
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: /^Compartir/ })),
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      "No se pudo copiar el enlace",
    );
  });

  it("is not offered for an offer with no address", () => {
    card(offer({ u: "" }));
    expect(screen.queryByRole("button", { name: /^Compartir/ })).toBeNull();
  });
});

describe("what the visitor opened (FR-8)", () => {
  it("draws a card as viewed once its page was opened", () => {
    card();
    expect(screen.queryByText("Vista")).toBeNull();
    act(() => markSeen(detailed.id));
    expect(screen.getByText("Vista")).toBeInTheDocument();
  });
});
