import { afterEach, describe, expect, it, vi } from "vitest";
import { land, spin } from "./roll";

// The legacy's rolling count (spec FR-2), on jsdom: what it builds, how it ends, and reduced motion.

const element = (text = "…") => {
  const el = document.createElement("span");
  el.textContent = text;
  return el;
};
const reduceMotion = (reduce: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("reduce"),
  }));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("spin", () => {
  it("turns each figure in a column of its own and keeps the marks still", () => {
    const el = element();
    spin(el, "000,000");
    expect(el.querySelectorAll(".roll__col")).toHaveLength(6);
    expect(
      [...el.querySelectorAll(".roll__mark")].map((mark) => mark.textContent),
    ).toEqual([","]);
    expect(el.getAttribute("aria-busy")).toBe("true");
    expect(el.dataset.rolling).toBe("turning");
  });

  it("does nothing with reduced motion asked for", () => {
    reduceMotion(true);
    const el = element();
    spin(el, "000,000");
    expect(el.textContent).toBe("…");
    expect(el.hasAttribute("aria-busy")).toBe(false);
  });
});

describe("land", () => {
  it("ends on the plain number, no longer busy", () => {
    vi.useFakeTimers();
    const el = element();
    spin(el, "000,000");
    land(el, "464,837");
    expect(el.dataset.rolling).toBe("landing");
    vi.runAllTimers();
    expect(el.textContent).toBe("464,837");
    expect(el.hasAttribute("aria-busy")).toBe(false);
    expect(el.dataset.rolling).toBeUndefined();
  });

  it("lets a later number win over an earlier landing", () => {
    vi.useFakeTimers();
    const el = element();
    spin(el, "000");
    land(el, "123");
    land(el, "456");
    vi.runAllTimers();
    expect(el.textContent).toBe("456");
  });

  it("just shows the number when nothing was turning, or with reduced motion", () => {
    const el = element();
    land(el, "12");
    expect(el.textContent).toBe("12");
    reduceMotion(true);
    const still = element();
    spin(still);
    land(still, "34");
    expect(still.textContent).toBe("34");
  });
});
