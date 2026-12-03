import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type {
  Dropped,
  LoadedPile,
  SearchResult,
  SearchState,
} from "@/features/offer-pile";
import { normaliseProfile } from "@/shared/plate/profile";
import { DroppedBox } from "./empty/dropped-box";
import { EmptyState } from "./empty/empty-state";
import { Results } from "./results";
import { offer, realIndex } from "./test-offers";
import { renderIn } from "./test-render";
import { UpdateLine } from "./update-line";

const degrees = JSON.parse(
  readFileSync(
    join(
      import.meta.dirname,
      "../offer-pile/test-fixtures/catalogues/degrees.json",
    ),
    "utf8",
  ),
) as LoadedPile["catalogues"]["degrees"];
const NOW = Date.parse("2026-12-03T12:00:00Z");

describe("no results (FR-9)", () => {
  it("says out of how many, each stage that left some out, and how to loosen", () => {
    renderIn(
      "es",
      <EmptyState
        total={1234}
        stages={{ COUNTRY: 900, TITLE: 334, PAY: 0, REGION: 0 }}
        locale="es"
        degrees={degrees}
      />,
    );
    expect(screen.getByRole("heading")).toHaveTextContent(
      "Ninguna de las 1.234 ofertas encaja",
    );
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(
      ["900fuera por país", "334fuera por su título"],
    );
    expect(screen.getByText(/Afloja los filtros/)).toBeInTheDocument();
  });

  it("says why each offer was left out with dbg, the first 300", () => {
    const one: Dropped = {
      offer: offer({ t: "Elektriker", c: "Acme" }),
      verdict: {
        ok: false,
        stage: "LANGUAGE",
        reason: "language-not-spoken",
        languages: ["de"],
      },
    };
    renderIn(
      "es",
      <DroppedBox
        dropped={Array.from({ length: 350 }, () => one)}
        locale="es"
        degrees={degrees}
      />,
    );
    expect(screen.getByRole("heading")).toHaveTextContent(
      "Ofertas descartadas (350)",
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(300);
    expect(rows[0]).toHaveTextContent(
      "[LANGUAGE] Elektriker — Acme — exige alemán",
    );
  });
});

describe("when the offers were updated (FR-10)", () => {
  const at = (hours: number) => new Date(NOW - hours * 3600_000).toISOString();

  it("says it always, and warns when the sources were read more than two days before", () => {
    const { unmount } = renderIn(
      "es",
      <UpdateLine
        index={{ generated_at: at(3), crawled_at: at(5) }}
        locale="es"
        now={NOW}
      />,
    );
    expect(
      screen.getByText(
        /Ofertas actualizadas hace 3 horas · Cada oferta enlaza a su fuente/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/se leyeron/)).toBeNull();
    unmount();
    renderIn(
      "en",
      <UpdateLine
        index={{ generated_at: at(30), crawled_at: at(80) }}
        locale="en"
        now={NOW}
      />,
    );
    expect(screen.getByText(/Offers updated yesterday/)).toBeInTheDocument();
    expect(
      screen.getByText(
        "The sources were last read 3 days ago; some offers may have closed since.",
      ),
    ).toBeInTheDocument();
  });
});

describe("the results' area (FR-1, FR-9)", () => {
  const pile = { index: realIndex(), catalogues: { degrees } } as LoadedPile;
  const result: SearchResult = {
    key: "k",
    offers: [],
    judged: 10,
    failed: [],
    stages: { COUNTRY: 10 },
    dropped: [],
    search: { ...normaliseProfile({}), places: [], km: 100 },
    reading: { words: [], placeWords: [], towns: [], countries: [], said: [] },
    areas: [],
    newestOnly: false,
    viaSources: [],
  };
  const empty = {
    offers: [],
    via: [],
    left: { REGION: 0, POSTED: 0, WORDS: 0 },
  };

  it("shows the empty state once a search is done with nothing, not while it downloads", () => {
    const done: SearchState = { status: "done", result };
    const { rerender } = renderIn(
      "es",
      <Results
        state={done}
        view={empty}
        pile={pile}
        more={vi.fn()}
        locale="es"
      />,
    );
    expect(
      screen.getByRole("heading", { name: /Ninguna de las 10/ }),
    ).toBeInTheDocument();
    const searching: SearchState = {
      status: "searching",
      progress: { done: 1, total: 3 },
      result,
    };
    rerender(
      <Results
        state={searching}
        view={empty}
        pile={pile}
        more={vi.fn()}
        locale="es"
      />,
    );
    expect(screen.queryByRole("heading", { name: /Ninguna/ })).toBeNull();
  });

  it("lists the offers of a search, and shows nothing before one", () => {
    const view = {
      offers: [offer({})],
      via: [],
      left: { REGION: 0, POSTED: 0, WORDS: 0 },
    };
    const { rerender } = renderIn(
      "es",
      <Results
        state={{ status: "done", result }}
        view={view}
        pile={pile}
        more={vi.fn()}
        locale="es"
      />,
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      "Técnico de mantenimiento",
    );
    rerender(
      <Results
        state={{ status: "nothing-asked" }}
        view={null}
        pile={pile}
        more={vi.fn()}
        locale="es"
      />,
    );
    expect(screen.queryByRole("heading")).toBeNull();
  });
});
