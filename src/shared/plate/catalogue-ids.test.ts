import { describe, expect, it } from "vitest";
import type { CatalogueIds } from "./catalogue-ids";
import fixture from "./test-fixtures/catalogue-ids.json";

const ids: CatalogueIds = fixture.ids;
const names = Object.keys(ids) as (keyof CatalogueIds)[];

describe("catalogue ids fixture", () => {
  it.each(names)(
    "%s starts with the legacy's recorded order, so old plates keep their meaning",
    (name) => {
      const legacy = fixture.legacyOrder[name];

      expect(ids[name].slice(0, legacy.length)).toEqual(legacy);
    },
  );

  it.each(names)("%s names each entry once", (name) => {
    expect(new Set(ids[name]).size).toBe(ids[name].length);
  });

  it("holds Catalan as the seventeenth language, after the legacy's sixteen", () => {
    expect(ids.languages.indexOf("ca")).toBe(16);
  });
});
