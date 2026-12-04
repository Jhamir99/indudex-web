import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  forgetLoadedMarks,
  forgetMarks,
  isOpened,
  isSeen,
  keepOpened,
  markSeen,
  SEEN_DAYS,
} from "./marks";
import { useSeen } from "./use-marks";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse("2026-12-03T12:00:00Z");

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  forgetLoadedMarks(() => NOW);
});
afterEach(() => vi.restoreAllMocks());

describe("what the visitor opened (FR-8)", () => {
  it("keeps a seen offer in this browser, under the legacy's key, after a reload", () => {
    markSeen("a1");
    expect(isSeen("a1")).toBe(true);
    expect(JSON.parse(localStorage.getItem("indudex:seen") ?? "[]")).toEqual([
      ["a1", Math.floor(NOW / DAY)],
    ]);
    forgetLoadedMarks(() => NOW);
    expect(isSeen("a1")).toBe(true);
  });

  it("forgets a mark after 90 days, and counts an older mark without a day from today", () => {
    markSeen("a1");
    forgetLoadedMarks(() => NOW + SEEN_DAYS * DAY);
    expect(isSeen("a1")).toBe(false);
    localStorage.setItem("indudex:seen", JSON.stringify(["old"]));
    forgetLoadedMarks(() => NOW);
    expect(isSeen("old")).toBe(true);
  });

  it("keeps the last 3,000", () => {
    for (let i = 0; i < 3005; i++) markSeen(`o${i}`);
    expect(
      JSON.parse(localStorage.getItem("indudex:seen") ?? "[]"),
    ).toHaveLength(3000);
  });

  it("keeps open details for the tab, the last 50", () => {
    keepOpened("a1", true);
    forgetLoadedMarks(() => NOW);
    expect(isOpened("a1")).toBe(true);
    keepOpened("a1", false);
    expect(isOpened("a1")).toBe(false);
    for (let i = 0; i < 60; i++) keepOpened(`o${i}`, true);
    expect(
      JSON.parse(sessionStorage.getItem("indudex:opened") ?? "[]"),
    ).toHaveLength(50);
  });

  it("keeps marks for the page when the storage refuses (a private window)", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    forgetLoadedMarks(() => NOW);
    expect(() => markSeen("p1")).not.toThrow();
    expect(isSeen("p1")).toBe(true);
  });

  it("says nothing is seen on the server, and follows a mark in the browser", () => {
    markSeen("s1");
    function Mark() {
      return <span>{String(useSeen("s1"))}</span>;
    }
    expect(renderToString(<Mark />)).toContain("false");
    const { result } = renderHook(() => useSeen("s2"));
    expect(result.current).toBe(false);
    act(() => markSeen("s2"));
    expect(result.current).toBe(true);
  });
});

describe("forgetting every mark (009 FR-2)", () => {
  it("removes both keys, empties the page's marks and redraws what showed them", () => {
    markSeen("a");
    keepOpened("b", true);
    const { result } = renderHook(() => useSeen("a"));
    expect(result.current).toBe(true);
    act(() => forgetMarks());
    expect(localStorage.getItem("indudex:seen")).toBeNull();
    expect(sessionStorage.getItem("indudex:opened")).toBeNull();
    expect([isSeen("a"), isOpened("b")]).toEqual([false, false]);
    expect(result.current).toBe(false);
    forgetLoadedMarks(() => NOW);
    expect(isSeen("a")).toBe(false);
  });

  it("forgets the page's marks when the storage refuses (a private window)", () => {
    markSeen("a");
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("refused");
    });
    forgetMarks();
    expect(isSeen("a")).toBe(false);
  });
});
