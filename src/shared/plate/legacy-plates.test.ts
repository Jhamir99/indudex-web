import { describe, expect, it } from "vitest";
import type { CatalogueIds } from "./catalogue-ids";
import { decodePlate, encodePlate } from "./codec";
import type { ProfileInput } from "./profile";
import catalogues from "./test-fixtures/catalogue-ids.json";
import legacy from "./test-fixtures/legacy-plates.json";

const ids: CatalogueIds = catalogues.ids;

// Plates made and read by the legacy's own code (scripts/legacy-plates.mts):
// this repo must write the same plates and read the same profiles.
describe("the legacy's plates", () => {
  it("covers every field and the legacy's old plates", () => {
    expect(legacy.made.length).toBeGreaterThan(250);
    expect(legacy.read.map(({ plate }) => plate[0])).toEqual([
      "A",
      "A",
      "A",
      "B",
      "B",
    ]);
  });

  it.each(legacy.made.map((entry, i) => [i, entry] as const))(
    "profile %i makes the legacy's plate and reads back as the legacy reads it",
    (_, { profile, plate, reading }) => {
      expect(encodePlate(profile as ProfileInput, ids)).toBe(plate);
      expect(decodePlate(plate, ids)).toEqual(reading);
    },
  );

  it.each(legacy.read.map(({ plate, reading }) => [plate, reading] as const))(
    "reads the old plate %s as the legacy does",
    (plate, reading) => {
      expect(decodePlate(plate, ids)).toEqual(reading);
    },
  );
});
