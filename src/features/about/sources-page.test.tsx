import { act, screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import es from "@messages/es.json";
import type { paths } from "@/lib/api/schema";
import { rebuiltText, RebuiltAt } from "./rebuilt-at";
import { loadSources, type SourcesData, SourcesView } from "./sources-page";
import { renderIn } from "./test-render";

// The sources page (spec FR-3), in Spanish.

const pile: SourcesData = {
  generatedAt: "2026-12-04T08:12:00Z",
  offers: 464837,
  sources: [
    {
      name: "Bundesrechenzentrum",
      url: "https://www.brz.gv.at/",
      licence: "CC BY 4.0",
      credit: "Bundesrechenzentrum",
    },
    {
      name: "Le Forem",
      url: "mailto:jobs@forem.be",
      licence: "CC BY-SA 4.0",
      credit: "",
    },
  ],
};

const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

describe("the sources' table", () => {
  it("lists each source with its licence and credit, linking only web addresses", () => {
    renderIn("es", <SourcesView pile={pile} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Fuentes" }),
    ).toBeInTheDocument();
    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(
      within(rows[1]!).getByRole("link", { name: "Bundesrechenzentrum" }),
    ).toHaveAttribute("href", "https://www.brz.gv.at/");
    expect(rows[1]).toHaveTextContent("CC BY 4.0 · Bundesrechenzentrum");
    expect(within(rows[2]!).queryByRole("link")).toBeNull();
    expect(rows[2]).toHaveTextContent(/^Le ForemCC BY-SA 4\.0$/);
    expect(screen.getByText(/464\.837 ofertas/)).toBeInTheDocument();
  });

  it("says when no pile is published, and keeps the credits", () => {
    renderIn("es", <SourcesView pile={null} />);
    expect(
      screen.getByText("La lista aún no está publicada."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "GeoNames" })).toHaveAttribute(
      "href",
      "https://www.geonames.org/",
    );
    expect(screen.getByRole("link", { name: "IndudexBot" })).toHaveAttribute(
      "href",
      "/es/about/our-bot",
    );
  });
});

describe("loading the sources on the server", () => {
  it("reads the current pile's index from API_URL", async () => {
    vi.stubEnv("API_URL", "http://api.internal:4000");
    const inside = createOpenApiHttp<paths>({
      baseUrl: "http://api.internal:4000",
    });
    server.use(
      inside.get("/pile", () =>
        HttpResponse.json({
          version: "20261204T081200Z",
          index: {
            generated_at: pile.generatedAt,
            counts: { offers: pile.offers },
            sources: {
              brz: {
                name: "Bundesrechenzentrum",
                url: "https://www.brz.gv.at/",
                licence: "CC BY 4.0",
                credit: "Bundesrechenzentrum",
              },
            },
          },
        } as never),
      ),
    );
    expect(await loadSources()).toEqual({
      ...pile,
      sources: [pile.sources[0]],
    });
  });

  it("gives no pile when the API answers nothing, or fails", async () => {
    server.use(
      http.get("/pile", () =>
        HttpResponse.json({ error: "not-published" } as never, { status: 503 }),
      ),
    );
    expect(await loadSources()).toBeNull();
    server.use(http.get("/pile", () => HttpResponse.error()));
    expect(await loadSources()).toBeNull();
  });
});

describe("when the pile was rebuilt", () => {
  it("says it in the publishing zone, then in the reader's", async () => {
    expect(rebuiltText(pile.generatedAt, "es", "Europe/Madrid")).toMatch(
      /09:12/,
    );
    const html = renderToString(
      <NextIntlClientProvider
        locale="es"
        messages={es}
        timeZone="Europe/Madrid"
      >
        <RebuiltAt generatedAt={pile.generatedAt} offers={pile.offers} />
      </NextIntlClientProvider>,
    );
    expect(html).toMatch(/09:12/);
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({
      timeZone: "America/New_York",
    } as Intl.ResolvedDateTimeFormatOptions);
    await act(async () => {
      renderIn(
        "es",
        <RebuiltAt generatedAt={pile.generatedAt} offers={pile.offers} />,
      );
    });
    expect(screen.getByText(/03:12/)).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
