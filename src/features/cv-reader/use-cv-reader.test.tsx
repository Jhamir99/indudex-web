import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, renderHook, screen } from "@testing-library/react";
import { HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { createOpenApiHttp } from "openapi-msw";
import { useState } from "react";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import type { paths } from "@/lib/api/schema";
import { normaliseProfile, type Profile } from "@/shared/plate/profile";
import { useCvLine } from "./cv-words";
import { renderIn } from "./test-render";
import { testPile } from "./test-pile";
import { forgetTitles } from "./read/suggest";
import { type CvState, useCvReader } from "./use-cv-reader";

// The reading's states, the ticks and Undo (spec FR-4, FR-9 to FR-12), over the real titles and pile, with the
// legacy's English CV as a text file (PDFs are file-text's tests: jsdom has no Worker for pdf.js).

const fixtures = join(process.cwd(), "src/features/cv-reader/test-fixtures");
const titles = JSON.parse(
  readFileSync(join(fixtures, "family-titles.json"), "utf8"),
);
const cvText = readFileSync(join(fixtures, "cv-en.txt"), "utf8");
const textFile = (text: string, name = "cv.txt") =>
  new File([text], name, { type: "text/plain" });

let asked: string[] = [];
let failTitles = false;
const http = createOpenApiHttp<paths>({ baseUrl: "http://localhost:4000" });
const server = setupServer(
  http.get("/pile/{version}/catalogues/{file}", ({ params }) => {
    asked.push(`${params.version}/${params.file}`);
    if (failTitles)
      return HttpResponse.json({ error: "no-such-file" }, { status: 404 });
    return HttpResponse.json(titles);
  }),
);
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
beforeEach(() => {
  asked = [];
  failTitles = false;
  forgetTitles();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const pile = testPile();

// 005's filters, as far as the reader uses them: the profile, and `choose` merging a change into it.
function useTestFilters(start: Partial<Profile> = {}) {
  const [profile, setProfile] = useState(() => normaliseProfile(start));
  const [chosen, setChosen] = useState(0);
  return {
    profile,
    chosen,
    choose: (next: (now: Profile) => Partial<Profile>) => {
      setProfile((now) => normaliseProfile({ ...now, ...next(now) }));
      setChosen((n) => n + 1);
    },
    set: (lists: Partial<Profile>) =>
      setProfile((now) => normaliseProfile({ ...now, ...lists })),
  };
}

function renderReader(start: Partial<Profile> = {}, version = pile.version) {
  return renderHook(() => {
    const filters = useTestFilters(start);
    const reader = useCvReader({ ...pile, version }, filters);
    return { filters, reader };
  });
}

describe("a reading (spec FR-4, FR-9)", () => {
  it("adds what the CV says to the ticks already there, through choose", async () => {
    const { result } = renderReader({ languages: ["fr"] });
    await act(() => result.current.reader.read(textFile(cvText)));
    expect(result.current.reader.state.status).toBe("ticked");
    const { profile, chosen } = result.current.filters;
    expect(chosen).toBe(1);
    expect(profile.languages.toSorted()).toEqual(["en", "es", "fr"]);
    expect(profile.degrees.toSorted()).toEqual(["mechanical", "naval"]);
    expect(profile.families[0]).toBe("2144");
  });

  it("downloads the titles only when a CV is read, once per version", async () => {
    const { result } = renderReader();
    expect(asked).toEqual([]);
    await act(() => result.current.reader.read(textFile(cvText)));
    await act(() => result.current.reader.read(textFile(cvText)));
    expect(asked).toEqual([`${pile.version}/family-titles.json`]);
    const other = renderReader({}, "20261203T000000Z");
    await act(() => other.result.current.reader.read(textFile(cvText)));
    expect(asked).toHaveLength(2);
  });

  it("says the reading failed when the titles do not come, and asks again for the next CV", async () => {
    failTitles = true;
    const { result } = renderReader();
    await act(() => result.current.reader.read(textFile(cvText)));
    expect(result.current.reader.state).toEqual({
      status: "failed",
      problem: "failed",
    });
    expect(result.current.filters.chosen).toBe(0);
    failTitles = false;
    await act(() => result.current.reader.read(textFile(cvText)));
    expect(result.current.reader.state.status).toBe("ticked");
    expect(asked).toHaveLength(2);
  });

  it("ticks nothing for a file too short, or one that names nothing of ours", async () => {
    const { result } = renderReader();
    await act(() => result.current.reader.read(textFile("Jane Doe")));
    expect(result.current.reader.state.status).toBe("empty");
    await act(() =>
      result.current.reader.read(
        textFile("Lorem ipsum dolor sit amet. ".repeat(20)),
      ),
    );
    expect(result.current.reader.state.status).toBe("none");
    expect(result.current.filters.chosen).toBe(0);
    expect(asked).toHaveLength(1);
  });

  it("refuses a Word file before reading it", async () => {
    const { result } = renderReader();
    await act(() =>
      result.current.reader.read(new File(["PK"], "cv.docx", { type: "" })),
    );
    expect(result.current.reader.state).toEqual({
      status: "failed",
      problem: "type",
    });
    expect(asked).toEqual([]);
  });
});

describe("Undo (spec FR-10)", () => {
  it("puts the three lists back, as a choice", async () => {
    const { result } = renderReader({ languages: ["fr"], families: ["2151"] });
    await act(() => result.current.reader.read(textFile(cvText)));
    expect(result.current.reader.canUndo).toBe(true);
    act(() => result.current.reader.undo());
    expect(result.current.reader.state.status).toBe("undone");
    expect(result.current.filters.chosen).toBe(2);
    expect(result.current.filters.profile.languages).toEqual(["fr"]);
    expect(result.current.filters.profile.families).toEqual(["2151"]);
    expect(result.current.filters.profile.degrees).toEqual([]);
  });

  it("is no longer offered once the ticks change", async () => {
    const { result } = renderReader();
    await act(() => result.current.reader.read(textFile(cvText)));
    act(() => result.current.filters.set({ languages: ["de"] }));
    expect(result.current.reader.canUndo).toBe(false);
  });

  it("undoes the last reading only", async () => {
    const { result } = renderReader();
    await act(() => result.current.reader.read(textFile(cvText)));
    const first = result.current.filters.profile;
    await act(() =>
      result.current.reader.read(
        textFile(`${cvText}\nGerman (fluent)\nElectrical engineer`),
      ),
    );
    act(() => result.current.reader.undo());
    expect(result.current.filters.profile.languages.toSorted()).toEqual(
      first.languages.toSorted(),
    );
  });
});

describe("the line (spec FR-10 to FR-12)", () => {
  function Line({ state }: { state: CvState }) {
    return <p>{useCvLine(state, pile)}</p>;
  }
  it.each<[CvState, RegExp]>([
    [{ status: "idle" }, /leído en este dispositivo/],
    [{ status: "reading", name: "cv.pdf" }, /^Leyendo cv\.pdf…$/],
    [
      {
        status: "ticked",
        found: {
          families: ["2144", "2151"],
          degrees: ["naval"],
          languages: ["es", "en"],
        },
        before: { families: [], degrees: [], languages: [] },
        after: { families: [], degrees: [], languages: [] },
      },
      /^Marcado a partir de tu CV: .+: Mecánicos?, .+ · titulaciones: .+ · idiomas: español, inglés\.$/,
    ],
    [{ status: "none" }, /marca los filtros a mano/],
    [{ status: "empty" }, /no tiene texto/],
    [{ status: "undone" }, /Se han quitado/],
    [{ status: "failed", problem: "protected" }, /contraseña/],
    [{ status: "failed", problem: "size" }, /20 MB/],
  ])("%j in Spanish", (state, said) => {
    renderIn("es", <Line state={state} />);
    expect(screen.getByRole("paragraph").textContent).toMatch(said);
  });
});
