import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { forgetLoadedMarks, isSeen } from "../marks/marks";
import { offer, realIndex, realOffers } from "../test-offers";
import { renderIn } from "../test-render";
import { MetaLine } from "./meta-line";
import { Tags } from "./tags";
import { Title } from "./title";

const NOW = Date.parse("2026-12-03T12:00:00Z");
const sources = realIndex().sources;

beforeEach(() => {
  localStorage.clear();
  forgetLoadedMarks(() => NOW);
});

describe("a card's title (FR-3)", () => {
  it("links to the offer at its source in a new tab with no referrer, and marks it seen when followed", () => {
    const o = offer({
      ts: "Técnico de mantenimiento industrial",
      t: "Tècnic de manteniment",
    });
    renderIn("es", <Title offer={o} locale="es" headingId="h" />);
    const link = screen.getByRole("link", {
      name: "Técnico de mantenimiento industrial",
    });
    expect(link).toHaveAttribute("href", o.u);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    fireEvent.click(link);
    expect(isSeen(o.id)).toBe(true);
  });

  it("switches to the original of a translated title", () => {
    renderIn(
      "es",
      <Title
        offer={offer({ t: "Elektriker", ts: "Electricista" })}
        locale="es"
        headingId="h"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mostrar original" }));
    expect(screen.getByRole("heading")).toHaveTextContent("Elektriker");
    expect(
      screen.getByRole("button", { name: "Mostrar traducción" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("says why an offer is untranslated, and has no link without an http address", () => {
    renderIn(
      "es",
      <Title
        offer={offer({
          t: "Mechatroniker",
          nt: "de",
          u: "mailto:x@example.org",
        })}
        locale="es"
        headingId="h"
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sin traducir" }));
    expect(
      screen.getByText("Su fuente pide que sus ofertas no se traduzcan."),
    ).toBeInTheDocument();
  });
});

describe("under the title (FR-4)", () => {
  it("says the employer, the town with its country opening Maps, and the age", () => {
    renderIn(
      "es",
      <MetaLine
        offer={offer({ g: [41.93, 2.25], d: "2026-11-29" })}
        locale="es"
        typedTowns={[]}
        now={NOW}
      />,
    );
    expect(screen.getByText("Acme")).toBeInTheDocument();
    const map = screen.getByRole("link", {
      name: "Abrir Vic, España en Google Maps",
    });
    expect(map).toHaveAttribute(
      "href",
      "https://www.google.com/maps/search/?api=1&query=41.93,2.25",
    );
    expect(map).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText("hace 4 días")).toBeInTheDocument();
  });

  it("keeps a town without a position as text, and links the employer to its row in the Index (010 FR-9)", () => {
    renderIn(
      "es",
      <MetaLine offer={offer({})} locale="es" typedTowns={[]} now={NOW} />,
    );
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute("href")).toMatch(
      /^\/es\/directory#employer\/.+/,
    );
  });
});

describe("the tags (FR-5)", () => {
  it("credits the source, and Adzuna as its terms ask, per country", () => {
    renderIn(
      "es",
      <Tags
        offer={offer({ s: "adzuna", cc: "de" })}
        locale="es"
        sources={sources}
      />,
    );
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Jobs", "Adzuna"]);
    expect(
      links.every(
        (link) => link.getAttribute("href") === "https://www.adzuna.de/",
      ),
    ).toBe(true);
  });

  it("says «via agency site» for an agency's own offer, and the source's short name otherwise", () => {
    const real = realOffers()[0];
    if (!real) throw new Error("no offer");
    const { unmount } = renderIn(
      "es",
      <Tags offer={real} locale="es" sources={sources} />,
    );
    expect(
      screen.getByText(`vía ${sources[real.s]?.short}`),
    ).toBeInTheDocument();
    unmount();
    renderIn(
      "es",
      <Tags
        offer={offer({ s: "careers", ag: 1 })}
        locale="es"
        sources={sources}
      />,
    );
    expect(screen.getByText("vía la web de la agencia")).toBeInTheDocument();
  });

  it("shows pay, mode, contract, working time and years when stated", () => {
    renderIn(
      "es",
      <Tags
        offer={offer({
          p: [30000, 34000, "EUR", "y"],
          w: "h",
          ct: "t6",
          wt: "p20",
          y: 3,
        })}
        locale="es"
        sources={sources}
      />,
    );
    const tags = within(screen.getByText(/vía/).parentElement as HTMLElement)
      .getAllByText(/.+/)
      .map((el) => el.textContent);
    expect(tags.join(" | ")).toMatch(/30\.000.*34\.000\s€ al año/);
    expect(tags).toEqual(
      expect.arrayContaining([
        "Híbrido",
        "Temporal · 6 meses",
        "Parcial · 20 h",
        "pide 3+ años",
      ]),
    );
  });
});
