import { describe, expect, it } from "vitest";
import { decodePlate } from "@/shared/plate/codec";
import catalogueIds from "@/shared/plate/test-fixtures/catalogue-ids.json";
import legacyPlates from "@/shared/plate/test-fixtures/legacy-plates.json";
import { hashWithoutOlderTown } from "./older-plate";
import { readSearchAddress } from "./search-address";

const ids = catalogueIds.ids;
// Plates the legacy's own code made with a town in them.
const withTown = legacyPlates.made.filter(
  (made) => (made.profile as { place?: unknown }).place,
);

describe("a plate with a town (FR-3)", () => {
  it("moves the town into the words and its distance into r, and writes the plate without it", () => {
    expect(withTown.length).toBeGreaterThan(50);
    for (const made of withTown) {
      const profile = decodePlate(made.plate, ids);
      const place = profile.place;
      if (!place) throw new Error(`no town read in ${made.plate}`);
      const hash = hashWithoutOlderTown(
        readSearchAddress(`#p=${made.plate}&q=ingeniero&a=ES51&dbg=1`),
        profile,
        ids,
      );
      const moved = readSearchAddress(hash ?? "");
      expect(moved.q).toBe(`ingeniero ${place.name}`);
      expect(new URLSearchParams(hash?.slice(1)).get("r") ?? "100").toBe(
        String(place.km === 100 ? 100 : place.km),
      );
      expect(moved.areas).toEqual(["ES51"]);
      expect(moved.dbg).toBe(true);
      if (moved.plate) {
        const back = decodePlate(moved.plate, ids);
        expect(back.place).toBeNull();
        expect({ ...back, place: null, v: 0 }).toEqual({
          ...profile,
          place: null,
          v: 0,
        });
      }
    }
  });

  it("leaves a plate without a town alone", () => {
    const plain = legacyPlates.made.find(
      (made) => !(made.profile as { place?: unknown }).place,
    );
    if (!plain) throw new Error("no plate without a town");
    expect(
      hashWithoutOlderTown(
        readSearchAddress(`#p=${plain.plate}`),
        decodePlate(plain.plate, ids),
        ids,
      ),
    ).toBeNull();
  });
});
