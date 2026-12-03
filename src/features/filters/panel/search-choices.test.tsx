import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testPile } from "../test-pile";
import { hashWithChoices, PAUSE_MS, useSearchChoices } from "./search-choices";
import { useFilters } from "./use-filters";

const pile = testPile();

describe("the address a choice writes (FR-15)", () => {
  it("puts the code and the regions in, keeps the words, distance and box, and no longer asks for the newest", () => {
    expect(
      hashWithChoices("#q=plc+girona&r=50&dbg=1&all", "BgAB", ["ES51"]),
    ).toBe("#p=BgAB&q=plc+girona&r=50&a=ES51&dbg=1");
    expect(hashWithChoices("#all", "", [])).toBe("#all=1");
    expect(hashWithChoices("#p=BgAB&a=ES51", "", [])).toBe("");
  });
});

describe("when a choice is searched (FR-15)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setUp(resultsShown: boolean) {
    const write = vi.fn();
    const hook = renderHook(
      ({ shown }) => {
        const filters = useFilters(pile, "es");
        return { filters, search: useSearchChoices(filters, shown, write) };
      },
      { initialProps: { shown: resultsShown } },
    );
    return { write, hook };
  }

  it("waits for the panel to close or Search while no results are shown", () => {
    const { write, hook } = setUp(false);
    act(() => hook.result.current.filters.choose({ countries: ["es"] }));
    act(() => hook.result.current.filters.choose({ families: ["7233"] }));
    act(() => vi.advanceTimersByTime(5 * PAUSE_MS));
    expect(write).not.toHaveBeenCalled();
    act(() => hook.result.current.search());
    expect(write).toHaveBeenCalledOnce();
    expect(write.mock.calls[0]?.[0]).toMatch(/^#p=/);
    act(() => hook.result.current.search());
    expect(write).toHaveBeenCalledOnce();
  });

  it("searches once, 400 ms after the last of quick choices, over results", () => {
    const { write, hook } = setUp(true);
    for (const families of [
      ["7233"],
      ["7233", "2144"],
      ["7233", "2144", "2512"],
    ]) {
      act(() => hook.result.current.filters.choose({ families }));
      act(() => vi.advanceTimersByTime(PAUSE_MS - 100));
    }
    expect(write).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(100));
    expect(write).toHaveBeenCalledOnce();
    expect(hook.result.current.filters.pending).toBe(false);
  });
});
