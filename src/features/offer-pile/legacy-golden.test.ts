import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { normaliseProfile, type ProfileInput } from "@/shared/plate/profile";
import { type JudgedSearch, makeJudge } from "./judge/judge";
import { sortOffers } from "./judge/order";
import type { Offer } from "./pile/pile-files";
import { shardFiles } from "./shards/shard-files";
import {
  fixtureCatalogue,
  fixtureIndex,
  fixtureOffers,
  fixturePlaces,
  fixtureWords,
} from "./test-fixtures";
import {
  compileGazetteer,
  countryNames,
  type Gazetteer,
  type Reading,
  readQuery,
  scopeCountries,
} from "./words/query";

// The legacy's own answers over the same fixtures (test-fixtures/legacy-golden.json: its README and `about` say how
// they were made): the judge's stage for every offer under 18 profiles, the kept offers' order, the files chosen, and
// 30 queries read (spec FR-5, FR-7, FR-9, FR-11, FR-13).

type Golden = {
  now: number;
  profiles: {
    name: string;
    input: ProfileInput;
    query: string;
    r: number;
    verdicts: string[];
    order: string[];
    files: string[];
  }[];
  queries: { q: string; reading: Reading }[];
};
const golden = JSON.parse(
  readFileSync(
    join(import.meta.dirname, "test-fixtures/legacy-golden.json"),
    "utf8",
  ),
) as Golden;

const offers: Offer[] = [
  ...fixtureOffers("latest.json").offers,
  ...fixtureOffers("7233-be-1.json").offers,
  ...fixtureWords<{ v: 1; offers: Offer[] }>("o-0.json").offers,
];
const unique = [...new Map(offers.map((offer) => [offer.id, offer])).values()];
const seniority = fixtureCatalogue("seniority");
const index = fixtureIndex();

let gazetteer: Gazetteer;
beforeAll(async () => {
  gazetteer = await compileGazetteer(
    fixturePlaces(),
    countryNames(fixtureCatalogue("countries")),
  );
});

describe("against the legacy's own code", () => {
  it.each(golden.profiles.map((profile) => [profile.name, profile] as const))(
    "%s: every offer's stage, the kept offers' order and the files chosen are the legacy's",
    (_name, expected) => {
      const profile = normaliseProfile(expected.input);
      const reading = readQuery(
        expected.query,
        expected.query ? gazetteer : null,
      );
      const search: JudgedSearch = {
        ...profile,
        countries: [...new Set([...profile.countries, ...reading.countries])],
        places: reading.towns,
        said: reading.said,
        km: expected.r,
      };
      const judge = makeJudge(search, seniority);
      const verdicts = offers.map((offer) => {
        const verdict = judge(offer);
        return verdict.ok ? "OK" : verdict.stage;
      });
      const differing = verdicts.flatMap((stage, i) =>
        stage === expected.verdicts[i]
          ? []
          : [`${offers[i]?.id}: ${stage} ≠ ${expected.verdicts[i]}`],
      );
      expect(differing).toEqual([]);

      const kept = unique.filter((offer) => judge(offer).ok);
      expect(
        sortOffers(kept, search, golden.now).map((offer) => offer.id),
      ).toEqual(expected.order);

      const reach =
        reading.towns.length || reading.countries.length
          ? scopeCountries(reading, gazetteer, expected.r)
          : [];
      const scope = {
        families: profile.families,
        countries: [...new Set([...profile.countries, ...reach])],
        remote: profile.remote || (!profile.countries.length && !reach.length),
        onlyRemote:
          profile.remote && !profile.countries.length && !reach.length,
      };
      expect(
        shardFiles(index, scope, {
          words: reading.words.length > 0,
          optional: true,
        }),
      ).toEqual(expected.files);
    },
  );

  it("reads every query as the legacy reads it", () => {
    for (const { q, reading } of golden.queries)
      expect([q, readQuery(q, gazetteer)]).toEqual([q, reading]);
  });
});
