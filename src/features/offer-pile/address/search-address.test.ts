import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hashOf,
  isNothingAsked,
  pushHash,
  readSearchAddress,
  replaceHash,
} from "./search-address";

// The legacy's hash.ts, read the same way.
describe("the search's parts of the address (FR-2)", () => {
  it("reads each part, with its default", () => {
    expect(readSearchAddress("")).toEqual({
      plate: "",
      q: "",
      r: 100,
      areas: [],
      all: false,
      co: false,
      dbg: false,
    });
    expect(
      readSearchAddress(
        "#p=BgAB&q=%20PLC+Girona%20&r=50&a=ES51,ES511&all&co=1&dbg=1",
      ),
    ).toEqual({
      plate: "BgAB",
      q: "PLC Girona",
      r: 50,
      areas: ["ES51", "ES511"],
      all: true,
      co: true,
      dbg: true,
    });
  });

  it("reads a distance the controls do not offer as the usual one, and drops what is not an area", () => {
    expect(readSearchAddress("#r=30").r).toBe(100);
    expect(readSearchAddress("#r=200").r).toBe(200);
    expect(readSearchAddress("#r=abc").r).toBe(100);
    expect(readSearchAddress("#a=ES51,es51,ES,ES51XYZW1,EL30").areas).toEqual([
      "ES51",
      "EL30",
    ]);
  });

  it("writes the parts set, in order, and nothing when none is", () => {
    expect(hashOf({ p: "BgAB", q: "PLC Girona", r: "", a: "ES51" })).toBe(
      "#p=BgAB&q=PLC+Girona&a=ES51",
    );
    expect(hashOf({ p: "", q: "" })).toBe("");
  });
});

describe("writing the address", () => {
  afterEach(() => window.history.replaceState(null, "", "/en"));

  it("replaces the hash without a new history entry, and says so", () => {
    window.history.replaceState(null, "", "/en#p=old");
    const before = window.history.length;
    const heard = vi.fn();
    window.addEventListener("hashchange", heard, { once: true });
    replaceHash("#p=new&q=vigo");
    expect(window.location.hash).toBe("#p=new&q=vigo");
    expect(window.history.length).toBe(before);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("never passes the router's own state, so Next's router learns the new address", () => {
    // Next's patched replaceState ignores a write carrying its `__NA` state, then writes its older address back.
    window.history.replaceState({ __NA: true }, "", "/en#q=old");
    const spy = vi.spyOn(window.history, "replaceState");
    replaceHash("#q=new");
    expect(spy).toHaveBeenCalledWith(null, "", "/en#q=new");
    spy.mockRestore();
  });
});

describe("a search the visitor asks for (005 FR-2)", () => {
  afterEach(() => window.history.replaceState(null, "", "/en"));

  it("adds one history entry, and says so; the same hash again only says so", () => {
    window.history.replaceState(null, "", "/en#q=plc");
    const before = window.history.length;
    const heard = vi.fn();
    window.addEventListener("hashchange", heard);
    pushHash("#q=plc+girona");
    expect(window.location.hash).toBe("#q=plc+girona");
    expect(window.history.length).toBe(before + 1);
    pushHash("#q=plc+girona");
    expect(window.history.length).toBe(before + 1);
    expect(heard).toHaveBeenCalledTimes(2);
    window.removeEventListener("hashchange", heard);
  });
});

describe("nothing asked (FR-4)", () => {
  it("is an empty plate with no words and no all", () => {
    expect(isNothingAsked(true, readSearchAddress(""))).toBe(true);
    expect(isNothingAsked(true, readSearchAddress("#dbg=1&r=50"))).toBe(true);
    expect(isNothingAsked(true, readSearchAddress("#q=plc"))).toBe(false);
    expect(isNothingAsked(true, readSearchAddress("#all"))).toBe(false);
    expect(isNothingAsked(false, readSearchAddress(""))).toBe(false);
  });
});
