import { act, fireEvent, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import legacyPlates from "@/shared/plate/test-fixtures/legacy-plates.json";
import { testPile } from "../test-pile";
import { renderIn } from "../test-render";
import { DistancePill } from "./distance-pill";
import { SearchBar } from "./search-bar";
import { looksLikeCode, PAUSE_MS, searchHash, useBar } from "./use-bar";

const { ids } = testPile();
const plate =
  legacyPlates.made.find((made) => Object.keys(made.profile).length > 1)
    ?.plate ?? "";

describe("what Search asks for (FR-2, FR-3)", () => {
  it("asks for the words with the filters set, or the newest offers when nothing is", () => {
    expect(
      searchHash({
        typed: " PLC Girona ",
        code: "BgAB",
        areas: ["ES51"],
        hash: "#r=50&dbg=1",
        ids,
      }).hash,
    ).toBe("#p=BgAB&q=PLC+Girona&a=ES51&r=50&dbg=1");
    expect(
      searchHash({ typed: "", code: "", areas: [], hash: "", ids }).hash,
    ).toBe("#all=1");
  });

  it("loads a plate pasted alone or with #p= in front, the bar emptied", () => {
    for (const typed of [plate, `#p=${plate}`, `p=${plate}`])
      expect(
        searchHash({ typed, code: "", areas: [], hash: "#q=old", ids }),
      ).toEqual({
        hash: `#p=${plate}`,
        unreadable: false,
        plateRead: true,
      });
  });

  it("takes a plate by its checksum while the pile is not in yet", () => {
    expect(
      searchHash({ typed: plate, code: "", areas: [], hash: "", ids: null })
        .plateRead,
    ).toBe(true);
  });

  it("says what looks like a code but does not read, and searches it as words", () => {
    const broken = `${plate.slice(0, -2)}Z9`;
    expect(looksLikeCode(broken)).toBe(true);
    expect(looksLikeCode("ingeniero")).toBe(false);
    const asked = searchHash({
      typed: broken,
      code: "",
      areas: [],
      hash: "",
      ids,
    });
    expect(asked.unreadable).toBe(true);
    expect(asked.hash).toBe(`#q=${broken}`);
  });
});

describe("typing (FR-2)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    window.history.replaceState(null, "", "/en");
  });

  it("writes the words at once over a list they narrow", () => {
    window.history.replaceState(null, "", "/en#p=BgAB");
    const write = vi.fn();
    const { result } = renderHook(() => useBar({ pageOfPile: false, write }));
    act(() => result.current.type("plc "));
    expect(write).toHaveBeenLastCalledWith("#p=BgAB&q=plc");
  });

  it("writes them after a pause over a page of the whole pile", () => {
    const write = vi.fn();
    const { result } = renderHook(() => useBar({ pageOfPile: true, write }));
    act(() => result.current.type("p"));
    act(() => result.current.type("pl"));
    act(() => result.current.type("plc"));
    expect(write).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(PAUSE_MS));
    expect(write).toHaveBeenCalledOnce();
    expect(write).toHaveBeenCalledWith("#q=plc");
  });
});

describe("the bar and the distance (FR-2, FR-4)", () => {
  it("searches on Enter or the button, and says an unreadable code", () => {
    const onSearch = vi.fn();
    renderIn(
      "es",
      <SearchBar
        typed="plc"
        onType={() => {}}
        onSearch={onSearch}
        unreadable
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    fireEvent.submit(screen.getByRole("search"));
    expect(onSearch).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Ese código no se puede leer",
    );
  });

  it("offers 25, 50, 100 and 200 km", () => {
    const onChange = vi.fn();
    renderIn("es", <DistancePill km={100} onChange={onChange} />);
    const select = screen.getByRole("combobox");
    expect(
      [...select.querySelectorAll("option")].map(
        (option) => option.textContent,
      ),
    ).toEqual(["25 km", "50 km", "100 km", "200 km"]);
    fireEvent.change(select, { target: { value: "50" } });
    expect(onChange).toHaveBeenCalledWith(50);
  });
});
