import { describe, expect, it } from "vitest";
import {
  CATALOGUE_NAMES,
  type OffersBlock,
  type WordPieces,
} from "./pile/pile-files";
import {
  fixtureCatalogue,
  fixtureIndex,
  fixtureOffers,
  fixturePlaces,
  fixtureRegions,
  fixtureWords,
} from "./test-fixtures";

describe("the real pile of the fixtures", () => {
  it("holds the index, the towns, the regions and the seven catalogues", () => {
    const index = fixtureIndex();
    expect(index.counts.offers).toBe(464_837);
    expect(index.words.dir).toBe("words");
    expect(Object.keys(index.families).length).toBeGreaterThan(60);
    expect(fixturePlaces().places.length).toBeGreaterThan(1000);
    expect(Object.keys(fixtureRegions().regions)).toContain("es");
    for (const name of CATALOGUE_NAMES)
      expect(fixtureCatalogue(name).about.importedFrom).toMatch(/indudex\.com/);
    expect(fixtureCatalogue("families").families.length).toBe(71);
    expect(fixtureCatalogue("occupations").occupations.length).toBe(644);
  });

  it("holds real offers, two of them with an unknown country written empty", () => {
    const latest = fixtureOffers("latest.json").offers;
    expect(latest).toHaveLength(500);
    expect(new Set(latest.flatMap((offer) => offer.f)).size).toBe(38);
    expect(latest.filter((offer) => offer.cc === "")).toHaveLength(2);
    expect(fixtureOffers("7233-be-1.json").offers).toHaveLength(500);
  });

  it("holds word index files of each kind", () => {
    expect(fixtureWords<WordPieces>("t-0.json").w.length).toBeGreaterThan(0);
    expect(fixtureWords<OffersBlock>("o-0.json").offers.length).toBe(357);
    expect(fixtureWords("b-0.json")).toHaveProperty("p");
    expect(fixtureWords("c-es.json")).toHaveProperty("p");
  });

  it("holds no contact data: no e-mail address or phone number outside the advert's address", () => {
    const offers = [
      ...fixtureOffers("latest.json").offers,
      ...fixtureOffers("7233-be-1.json").offers,
      ...fixtureWords<OffersBlock>("o-0.json").offers,
    ];
    const email = /[\w.+-]+@[\w-]+\.[a-z]{2,}/;
    const phone = /(?:\+|00)\d{2}[\d \-/]{7,}\d/;
    for (const offer of offers)
      for (const [field, value] of Object.entries(offer))
        if (typeof value === "string" && !["u", "d", "x", "id"].includes(field))
          expect([
            offer.id,
            field,
            email.test(value) || phone.test(value),
          ]).toEqual([offer.id, field, false]);
  });
});
