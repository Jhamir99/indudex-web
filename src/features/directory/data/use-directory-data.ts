"use client";

import { useCallback, useEffect, useState } from "react";
import {
  compileGazetteer,
  countryNames,
  type Gazetteer,
  type LoadedPile,
  readPile,
} from "@/features/offer-pile";
import { encodePlate } from "@/shared/plate/codec";
import { areaLabel, type Areas } from "@/shared/places/area-lists";
import { countryOfArea } from "@/shared/places/areas";
import {
  type CompanyRow,
  companyKinds,
  type EmployerData,
  type RegisteredData,
} from "../rows/companies";
import { searchForms } from "../rows/index-search";
import { alphabetise, type CountryRow } from "../rows/list";
import { warmWhenIdle } from "../rows/warm-when-idle";
import { directoryFiles } from "./directory-files";

// What the Index reads (spec FR-6; the legacy's useDirectoryData): the pile (004's readPile: the index's countries,
// the catalogues, the regions), then the employers (the largest file, asked for at once but waited for only once the
// countries are drawn), then the registers' companies, all countries at once, in the background. A failure is said,
// and Try again reads again.

// A row's search forms, place and countries, worked out ahead (its getters keep them).
const warm = (row: CompanyRow) => {
  void row.form;
  void row.where;
  void row.byCountry;
};

// The offers with no fixed country stay text: no country row opens them alone.
const NOT_STATED = "xx";

export type DirectoryData = {
  // The countries are drawn; the employers are in.
  ready: boolean;
  loaded: boolean;
  failed: string | null;
  pile: LoadedPile | null;
  countries: CountryRow[];
  companies: CompanyRow[];
  areas: Areas;
  gazetteer: Gazetteer | null;
  placeText: (town: string, code: string) => string;
  areaName: (code: string) => string;
  // The search page's address for some countries (their profile code), "" when the catalogue knows none of them.
  hashOf: (ccs: readonly string[]) => string;
};

const EMPTY: DirectoryData = {
  ready: false,
  loaded: false,
  failed: null,
  pile: null,
  countries: [],
  companies: [],
  areas: { regions: {}, provinces: {} } as unknown as Areas,
  gazetteer: null,
  placeText: (town) => town,
  areaName: (code) => code,
  hashOf: () => "",
};

export function useDirectoryData(
  locale: string,
  countryName: (cc: string) => string,
) {
  const [data, setData] = useState<DirectoryData>(EMPTY);
  const [turn, setTurn] = useState(0);
  const retry = useCallback(() => {
    setData((now) => ({ ...now, failed: null }));
    setTurn((n) => n + 1);
  }, []);

  useEffect(() => {
    let live = true;
    const read = async () => {
      const pile = await readPile();
      // A list of employers that does not come is an error, not "0 employers"; waited for below.
      const employers = directoryFiles.companies(pile.version);
      employers.catch(() => {});
      const areas = pile.regions as unknown as Areas;
      const areaName = (code: string) => {
        const cc = countryOfArea(code);
        const entry = areas.provinces[cc]?.[code] ?? areas.regions[cc]?.[code];
        return entry ? areaLabel(code, String(entry[0]), locale) : code;
      };
      const known = countryNames(pile.catalogues.countries);
      const alias = Object.fromEntries(known.map((c) => [c.iso, c.names]));
      const gazetteer = await compileGazetteer({}, known).catch(() => null);
      const hashOf = (ccs: readonly string[]) => {
        const ok = ccs.filter((cc) => pile.ids.countries.includes(cc));
        return ok.length
          ? `#p=${encodePlate({ countries: ok }, pile.ids)}`
          : "";
      };
      const countries = alphabetise(
        Object.entries(pile.index.counts.by_country)
          .filter(([cc]) => cc !== NOT_STATED)
          .map(([cc, count]) => {
            const name = countryName(cc);
            return {
              cc,
              name,
              count,
              at: 0,
              ...searchForms(name, ...(alias[cc] ?? [])),
            };
          }),
        locale,
      );
      const env = { areas, groups: {}, lang: locale, countryName, areaName };
      if (!live) return;
      setData({
        ...EMPTY,
        ready: true,
        pile,
        countries,
        areas,
        gazetteer,
        areaName,
        hashOf,
        placeText: companyKinds(env).placeText,
      });
      const list = await employers;
      const kinds = companyKinds({ ...env, groups: list.groups });
      const companies = alphabetise<CompanyRow>(
        // openapi-fetch widens tuples into arrays: the rows are the schema's.
        list.companies.map((row) => new kinds.Employer(row as EmployerData)),
        locale,
      );
      if (!live) return;
      setData((now) => ({
        ...now,
        loaded: true,
        companies,
        placeText: kinds.placeText,
      }));
      void warmWhenIdle(companies, warm, () => live);
      // Then the registers' companies, every country's file at once, in the background.
      const files = await Promise.all(
        Object.keys(list.local).map((cc) =>
          directoryFiles.register(pile.version, cc).catch(() => null),
        ),
      );
      const all = alphabetise<CompanyRow>(
        [
          ...companies,
          ...files.flatMap((file) =>
            (file?.companies ?? []).map(
              (row) => new kinds.Registered(row as RegisteredData),
            ),
          ),
        ],
        locale,
      );
      if (!live) return;
      setData((now) => ({ ...now, companies: all }));
      void warmWhenIdle(all, warm, () => live);
    };
    read().catch((error: unknown) => {
      if (live)
        setData((now) => ({
          ...now,
          failed: error instanceof Error ? error.message : String(error),
        }));
    });
    return () => {
      live = false;
    };
  }, [locale, countryName, turn]);

  return { ...data, retry };
}
