import type { Areas } from "@/shared/places/area-lists";
import {
  countryOfArea,
  countryOfPlace,
  isAreaPlace,
} from "@/shared/places/areas";
import { type Forms, searchForms } from "./index-search";

// The Index's companies (spec FR-3; the legacy's features/directory/companies.ts): every employer the site has listed
// (companies.json) and the open registers' companies (companies/<cc>.json). A row is worked out as it is read, not when
// the files arrive: a list draws 200 of 155,000 names, and working each one out as they arrived held the legacy's page
// blank for a second, four on a phone. Each part is worked out the first time something reads it and kept on the whole
// row (`home`): a row narrowed to some places (list.ts) is made from it and reads the same working-out.

export type Env = {
  areas: Areas;
  groups: Record<string, Record<string, string>>;
  lang: string;
  countryName: (cc: string) => string;
  areaName: (code: string) => string;
};
export type EmployerData = [
  name: string,
  offers: number,
  group: string,
  places: Record<string, number>,
  town: string,
  code: string,
];
export type RegisteredData = [
  name: string,
  nuts: string,
  town: string,
  site: string,
];

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function companyKinds(env: Env) {
  const { areas, groups, lang, countryName, areaName } = env;
  // An employer's place as people say it: town, region, country ("Santpedor, Cataluña, España"), from its town's
  // NUTS 3 code; a region named like its town is said once ("Berlin, Alemania").
  const regionCache = new Map<string, string>();
  const regionOf = (code: string) => {
    let region = regionCache.get(code);
    if (region === undefined) {
      const shelf = areas.regions[countryOfArea(code)] ?? {};
      region = Object.keys(shelf).find((r) => code.startsWith(r)) ?? "";
      regionCache.set(code, region);
    }
    return region;
  };
  const placeText = (town: string, code: string) => {
    if (!code) return town;
    const region = regionOf(code);
    const said: string[] = [];
    for (const part of [
      town,
      region && areaName(region),
      countryName(countryOfArea(code)),
    ])
      if (part && !said.some((p) => fold(p) === fold(part))) said.push(part);
    return said.join(", ");
  };
  // The names an employer is found by its place: its town, and every name of the provinces and regions it has offers
  // in or is registered in, once for each town and set of places.
  const placeForms = new Map<string, Forms>();
  const placeFormsOf = (town: string, places: Record<string, number>) => {
    const codes = Object.keys(places).filter(isAreaPlace);
    const key = `${town}|${codes.join()}`;
    let forms = placeForms.get(key);
    if (!forms) {
      // Each entry is [names…, offers]: the count is dropped.
      const names = codes.flatMap((code) =>
        [code, regionOf(code)].flatMap((c) => {
          const cc = countryOfArea(c);
          const entry = areas.provinces[cc]?.[c] ?? areas.regions[cc]?.[c];
          return (entry ?? []).slice(0, -1) as string[];
        }),
      );
      forms = searchForms(town, ...new Set(names));
      placeForms.set(key, forms);
    }
    return forms;
  };
  // An employer with no town but its offers in one province is said by that province's region and country; one with a
  // town and no code, by its town alone (no region is guessed for it).
  const onlyCode = (places: Record<string, number>) => {
    const codes = Object.keys(places).filter(isAreaPlace);
    return codes.length === 1 ? (codes[0] as string) : "";
  };
  const countriesOf = (places: Record<string, number>) => {
    const by: Record<string, number> = {};
    for (const [at, n] of Object.entries(places))
      by[countryOfPlace(at)] = (by[countryOfPlace(at)] ?? 0) + n;
    return by;
  };

  class Company {
    at = 0;
    home: Company = this;
    forms: Forms | null = null;
    placeFormsCache: Forms | null = null;
    countriesCache: Record<string, number> | null = null;
    said: string | null = null;
    country?: string;
    site?: string;
    group?: string;
    there?: boolean;
    total?: number;
    constructor(
      public name: string,
      public count: number,
      public places: Record<string, number>,
      public town: string,
      public code: string,
    ) {}
    get form() {
      const home = this.home;
      return (home.forms ??= searchForms(home.name)).form;
    }
    get solid() {
      const home = this.home;
      return (home.forms ??= searchForms(home.name)).solid;
    }
    get where() {
      const home = this.home;
      return (home.placeFormsCache ??= placeFormsOf(home.town, home.places));
    }
    get byCountry() {
      const home = this.home;
      return (home.countriesCache ??= countriesOf(home.places));
    }
    get kind() {
      return "";
    }
    get note() {
      return "";
    }
  }
  // An employer; its kind in Catalan falls back on the Spanish before the English, as the site's labels do.
  class Employer extends Company {
    constructor([
      name,
      count,
      group,
      places = {},
      town = "",
      code = "",
    ]: EmployerData) {
      super(name, count, places, town, code);
      this.group = group;
    }
    override get kind() {
      const g = groups[this.group ?? ""];
      return g?.[lang] || (lang === "ca" && g?.es) || g?.en || "";
    }
    override get note() {
      const home = this.home;
      return (home.said ??= [
        home.kind,
        placeText(
          home.town,
          home.code || (home.town ? "" : onlyCode(home.places)),
        ),
      ]
        .filter(Boolean)
        .join(" · "));
    }
  }
  // A register's company; its country tells its panel from an employer's of the same name.
  class Registered extends Company {
    constructor([name, nuts, town, site]: RegisteredData) {
      super(name, 0, { [nuts]: 0 }, town, nuts);
      this.site = site;
      this.country = countryOfArea(nuts);
    }
    override get note() {
      const home = this.home;
      return (home.said ??= placeText(home.town, home.code));
    }
  }
  return { Employer, Registered, placeText };
}

export type CompanyRow = InstanceType<
  | ReturnType<typeof companyKinds>["Employer"]
  | ReturnType<typeof companyKinds>["Registered"]
>;
