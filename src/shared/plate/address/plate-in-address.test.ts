import { afterEach, describe, expect, it, vi } from "vitest";
import { hashWithPlate, plateFromHash, writePlate } from "./plate-in-address";

afterEach(() => {
  history.replaceState(null, "", window.location.pathname);
});

describe("plateFromHash", () => {
  it.each([
    ["#p=BgAAAA", "BgAAAA"],
    ["#q=engineer&p=BgAAAA", "BgAAAA"],
    ["p=BgAAAA", "BgAAAA"],
    ["#p=%20BgAAAA%20", "BgAAAA"],
    ["#p=", ""],
    ["#q=engineer", ""],
    ["", ""],
  ])("reads %j as %j", (hash, plate) => {
    expect(plateFromHash(hash)).toBe(plate);
  });
});

describe("hashWithPlate", () => {
  it("adds the plate to an empty hash", () => {
    expect(hashWithPlate("", "BgAAAA")).toBe("#p=BgAAAA");
  });

  it("replaces the plate and keeps the other parts", () => {
    expect(hashWithPlate("#q=naval&p=old&r=50", "BgAAAA")).toBe(
      "#q=naval&p=BgAAAA&r=50",
    );
  });

  it("takes the plate out for an empty one, keeping the rest", () => {
    expect(hashWithPlate("#p=old&q=naval", "")).toBe("#q=naval");
    expect(hashWithPlate("#p=old", "")).toBe("");
  });
});

describe("writePlate", () => {
  it("puts the plate in the address without a new history entry", () => {
    history.replaceState(null, "", "/es#q=naval");
    const entries = history.length;

    writePlate("BgAAAA");

    expect(window.location.pathname).toBe("/es");
    expect(window.location.hash).toBe("#q=naval&p=BgAAAA");
    expect(history.length).toBe(entries);
  });

  it("never passes the router's own state, so Next's router learns the new address", () => {
    history.replaceState({ __NA: true }, "", "/es#q=naval");
    const spy = vi.spyOn(history, "replaceState");
    writePlate("BgAAAA");
    expect(spy).toHaveBeenCalledWith(null, "", "/es#q=naval&p=BgAAAA");
    spy.mockRestore();
  });

  it("tells whoever follows the hash that it changed", () => {
    const heard = vi.fn();
    window.addEventListener("hashchange", heard);

    writePlate("BgAAAA");

    window.removeEventListener("hashchange", heard);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard.mock.calls[0][0].newURL).toMatch(/#p=BgAAAA$/);
  });

  it("does nothing when the plate is already there", () => {
    history.replaceState(null, "", "#p=BgAAAA");
    const heard = vi.fn();
    window.addEventListener("hashchange", heard);

    writePlate("BgAAAA");

    window.removeEventListener("hashchange", heard);
    expect(heard).not.toHaveBeenCalled();
  });

  it("leaves no # behind when the last part goes", () => {
    history.replaceState(null, "", "/es#p=BgAAAA");

    writePlate("");

    expect(window.location.href).toMatch(/\/es$/);
  });
});
