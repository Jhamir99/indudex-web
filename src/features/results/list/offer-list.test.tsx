import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  LoadedPile,
  Offer,
  OfferView,
  SearchResult,
} from "@/features/offer-pile";
import { normaliseProfile } from "@/shared/plate/profile";
import { offer, realIndex } from "../test-offers";
import { renderIn } from "../test-render";
import { OfferList } from "./offer-list";

const degrees = JSON.parse(
  readFileSync(
    join(
      import.meta.dirname,
      "../../offer-pile/test-fixtures/catalogues/degrees.json",
    ),
    "utf8",
  ),
);
const pile = { index: realIndex(), catalogues: { degrees } } as Pick<
  LoadedPile,
  "index" | "catalogues"
>;
const many = (n: number, prefix = "o"): Offer[] =>
  Array.from({ length: n }, (_, i) =>
    offer({ id: `${prefix}${i}`, t: `Oferta ${prefix}${i}` }),
  );
const resultOf = (
  key: string,
  words?: SearchResult["words"],
): SearchResult => ({
  key,
  offers: [],
  judged: 0,
  failed: [],
  stages: {},
  dropped: [],
  search: { ...normaliseProfile({}), places: [], km: 100 },
  reading: { words: [], placeWords: [], towns: [], countries: [], said: [] },
  areas: [],
  newestOnly: false,
  viaSources: [],
  ...(words ? { words } : {}),
});
const view = (own: Offer[], via: Offer[] = []): OfferView => ({
  offers: own,
  via,
  left: { REGION: 0, POSTED: 0, WORDS: 0 },
});

// A stand-in IntersectionObserver the test can trigger.
let seen: (() => void) | null = null;
beforeEach(() => {
  seen = null;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private readonly callback: IntersectionObserverCallback) {}
      observe() {
        seen = () =>
          this.callback(
            [{ isIntersecting: true } as IntersectionObserverEntry],
            this as never,
          );
      }
      disconnect() {
        seen = null;
      }
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

const cards = () => screen.getAllByRole("heading", { level: 3 }).length;

describe("the list (FR-1, FR-2)", () => {
  it("shows forty at a time, then the rest, the button gone at the end", () => {
    renderIn(
      "es",
      <OfferList
        result={resultOf("a")}
        view={view(many(100))}
        loading={false}
        more={vi.fn()}
        pile={pile}
        locale="es"
      />,
    );
    expect(cards()).toBe(40);
    fireEvent.click(
      screen.getByRole("button", { name: "Ver más (quedan 60)" }),
    );
    expect(cards()).toBe(80);
    act(() => seen?.());
    expect(cards()).toBe(100);
    expect(screen.queryByRole("button", { name: /^Ver más/ })).toBeNull();
  });

  it("puts the intermediaries' offers after their line, once the employers' are shown", () => {
    renderIn(
      "es",
      <OfferList
        result={resultOf("a")}
        view={view(many(3), many(2, "v"))}
        loading={false}
        more={vi.fn()}
        pile={pile}
        locale="es"
      />,
    );
    expect(screen.getByText("Vía intermediarios (2)")).toBeInTheDocument();
    const titles = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent);
    expect(titles).toEqual([
      "Oferta o0",
      "Oferta o1",
      "Oferta o2",
      "Oferta v0",
      "Oferta v1",
    ]);
  });

  it("keeps what Show more opened for the same search, and starts again for a new one", () => {
    const { rerender } = renderIn(
      "es",
      <OfferList
        result={resultOf("a")}
        view={view(many(100))}
        loading={false}
        more={vi.fn()}
        pile={pile}
        locale="es"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^Ver más/ }));
    rerender(
      <OfferList
        result={resultOf("a")}
        view={view(many(100))}
        loading={false}
        more={vi.fn()}
        pile={pile}
        locale="es"
      />,
    );
    expect(cards()).toBe(80);
    rerender(
      <OfferList
        result={resultOf("b")}
        view={view(many(100))}
        loading={false}
        more={vi.fn()}
        pile={pile}
        locale="es"
      />,
    );
    expect(cards()).toBe(40);
  });

  it("fetches a words-only search's next page once per press, never while one loads", () => {
    const more = vi.fn().mockResolvedValue(undefined);
    const words = {
      numbers: Array.from({ length: 120 }, (_, i) => i),
      via: 0,
      next: 40,
      expired: 0,
    };
    const { rerender } = renderIn(
      "es",
      <OfferList
        result={resultOf("w", words)}
        view={view(many(40))}
        loading={false}
        more={more}
        pile={pile}
        locale="es"
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Ver más (quedan 80)" }),
    );
    expect(more).toHaveBeenCalledOnce();
    rerender(
      <OfferList
        result={resultOf("w", words)}
        view={view(many(40))}
        loading
        more={more}
        pile={pile}
        locale="es"
      />,
    );
    const button = screen.getByRole("button", { name: /^Ver más/ });
    expect(button).toBeDisabled();
    act(() => seen?.());
    fireEvent.click(button);
    expect(more).toHaveBeenCalledOnce();
  });
});
