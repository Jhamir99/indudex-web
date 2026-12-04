import type { components } from "@/lib/api/schema";

type Regions = components["schemas"]["PublishedRegions"];

// The ticked lists under a country (spec FR-6; the legacy's app/lib/{areas,area-lists,area-names}.ts): its regions
// A to Z, all ticked at first (the whole country); with some ticked, each of those opens its provinces the same way.
// Nothing finer than a province, and no list of one. What is chosen travels as NUTS codes in the address's `a`: none
// for a whole country, a region's for a whole region, the provinces' otherwise. Ticks are returned anew, never
// changed in place, so they can be React state.

// One row of a list: an area's code, its name and its count of offers.
export type AreaRow = [code: string, name: string, count: number];
export type Lists = { regions: AreaRow[]; provinces: AreaRow[] };
export type Ticks = { regions: Set<string>; provinces: Set<string> };
export type Areas = Pick<Regions, "regions" | "provinces">;

// A region's or province's name as a page shows it: Eurostat writes its own way ("Prov. Antwerpen", "Limburg (NL)",
// both Brussels names in one), and Catalan pages name Spain's regions in Catalan («Catalunya», not «Cataluña»).
const IN_CATALAN: Record<string, string> = {
  ES11: "Galícia",
  ES12: "Astúries",
  ES13: "Cantàbria",
  ES21: "País Basc",
  ES22: "Navarra",
  ES24: "Aragó",
  ES30: "Comunitat de Madrid",
  ES41: "Castella i Lleó",
  ES42: "Castella-la Manxa",
  ES51: "Catalunya",
  ES61: "Andalusia",
  ES62: "Regió de Múrcia",
  ES63: "Ceuta",
  ES64: "Melilla",
  ES70: "Canàries",
};
const FIXED: Record<string, string> = {
  FR1: "Île-de-France",
  FRB: "Centre-Val de Loire",
  FRY: "Outre-mer",
};
export function areaLabel(code: string, name: string, locale: string): string {
  if (locale === "ca" && IN_CATALAN[code]) return IN_CATALAN[code];
  if (FIXED[code]) return FIXED[code];
  // Brussels under its French name and its Dutch one: the page's, or the French.
  if (/^BE1/.test(code))
    return name.split(/\s*\/\s*/)[locale === "nl" ? 1 : 0] || name;
  return name.replace(/^Prov\.\s+/u, "").replace(/\s+\([A-Z]{2}\)$/u, "");
}

// A region's provinces among a country's: the ones its code begins.
export const provincesOf = (
  region: string,
  provinceCodes: readonly string[],
): string[] => provinceCodes.filter((province) => province.startsWith(region));

const codesIn = (list: readonly AreaRow[]) => list.map(([code]) => code);
const byName = (a: AreaRow, b: AreaRow) =>
  a[1].localeCompare(b[1], undefined, { sensitivity: "base" });
// The count regions.json gives an area: the last of its names and offers.
const offersOf = (names: readonly (string | number)[]) => Number(names.at(-1));

// A country's lists from regions.json ({ code: [names…, offers] }): the ones with offers, A to Z.
export function areaListsOf(areas: Areas, cc: string, locale: string): Lists {
  const of = (kind: "regions" | "provinces") =>
    Object.entries(areas[kind][cc] ?? {})
      .map(([code, names]): AreaRow => [
        code,
        areaLabel(code, String(names[0]), locale),
        offersOf(names),
      ])
      .filter(([, , count]) => count > 0)
      .sort(byName);
  return { regions: of("regions"), provinces: of("provinces") };
}

// The ticks the codes chosen stand for: every region (so every province) when none of the codes is this country's
// (the whole country); else the regions the codes fall in, and in each the provinces a code covers.
export function ticksFrom(
  codes: readonly string[],
  regionCodes: readonly string[],
  provinceCodes: readonly string[],
): Ticks & { whole: boolean } {
  const mine = codes.filter((code) =>
    regionCodes.some((region) => code.startsWith(region)),
  );
  if (!mine.length)
    return {
      whole: true,
      regions: new Set(regionCodes),
      provinces: new Set(provinceCodes),
    };
  return {
    whole: false,
    regions: new Set(
      regionCodes.filter((region) =>
        mine.some((code) => code.startsWith(region)),
      ),
    ),
    provinces: new Set(
      provinceCodes.filter((province) =>
        mine.some((code) => province.startsWith(code)),
      ),
    ),
  };
}

// The codes a country's ticks stand for: none when all its regions are ticked, or none is (the whole country); for
// each region ticked, the region's code when all its provinces are ticked, or none is shown or ticked, else the
// provinces ticked.
export function codesFrom(
  regionCodes: readonly string[],
  provinceCodes: readonly string[],
  tickedRegions: readonly string[],
  tickedProvinces: readonly string[],
): string[] {
  const ticked = regionCodes.filter((region) => tickedRegions.includes(region));
  if (!ticked.length || ticked.length === regionCodes.length) return [];
  const out: string[] = [];
  for (const region of ticked) {
    const all = provincesOf(region, provinceCodes);
    const mine = all.filter((province) => tickedProvinces.includes(province));
    if (all.length <= 1 || !mine.length || mine.length === all.length)
      out.push(region);
    else out.push(...mine);
  }
  return out;
}

export const ticksOf = (chosen: readonly string[], lists: Lists) =>
  ticksFrom(chosen, codesIn(lists.regions), codesIn(lists.provinces));
export const codesOf = (lists: Lists, ticks: Ticks): string[] =>
  codesFrom(
    codesIn(lists.regions),
    codesIn(lists.provinces),
    [...ticks.regions],
    [...ticks.provinces],
  );

const copy = (ticks: Ticks): Ticks => ({
  regions: new Set(ticks.regions),
  provinces: new Set(ticks.provinces),
});

// A region ticked comes with all its provinces ticked, and unticked takes them with it; a province alone.
export function tickArea(
  kind: "region" | "province",
  code: string,
  checked: boolean,
  lists: Lists,
  ticks: Ticks,
): Ticks {
  const next = copy(ticks);
  const how = checked ? "add" : "delete";
  if (kind === "province") {
    next.provinces[how](code);
    return next;
  }
  next.regions[how](code);
  for (const province of provincesOf(code, codesIn(lists.provinces)))
    next.provinces[how](province);
  return next;
}

// The "All" tick over a country's regions: all of them ticked (the whole country), or none.
export const tickAllAreas = (lists: Lists, on: boolean): Ticks => ({
  regions: new Set(on ? codesIn(lists.regions) : []),
  provinces: new Set(on ? codesIn(lists.provinces) : []),
});

// The "All" tick over a region's provinces: all of them ticked (the whole region), or none.
export function tickAllProvinces(
  region: string,
  lists: Lists,
  ticks: Ticks,
  on: boolean,
): Ticks {
  const next = copy(ticks);
  for (const province of provincesOf(region, codesIn(lists.provinces)))
    next.provinces[on ? "add" : "delete"](province);
  return next;
}

// An area chosen from the search box: its country gets just that area when it was whole (or not ticked), and the
// area beside the others when some were chosen. A province chosen in a region ticked whole leaves that region with
// it alone.
export function pickArea(
  code: string,
  lists: Lists,
  ticks: Ticks,
  wasTicked: boolean,
): Ticks {
  const region = lists.regions.find(([regionCode]) =>
    code.startsWith(regionCode),
  )?.[0];
  if (!region) return ticks;
  const next =
    !wasTicked || !codesOf(lists, ticks).length
      ? { regions: new Set<string>(), provinces: new Set<string>() }
      : copy(ticks);
  const mine = provincesOf(region, codesIn(lists.provinces));
  const regionWhole =
    !next.regions.has(region) ||
    mine.every((province) => next.provinces.has(province));
  next.regions.add(region);
  if (code === region) {
    for (const province of mine) next.provinces.add(province);
    return next;
  }
  if (regionWhole) for (const province of mine) next.provinces.delete(province);
  next.provinces.add(code);
  return next;
}

// A region or province found by its name, with its place and count.
export type AreaHit = {
  code: string;
  name: string;
  place: string;
  count: number;
};

// The regions and provinces of every country whose names hold what is typed, for the search box, the fullest first:
// only those the lists would show (a country of one region has no list, nor a region of one province). A name holds
// what is typed when one of its words starts with it ("bar" finds Barcelona, not Lombardia); any of its names counts.
export function areaHits(
  areas: Areas,
  typed: string,
  {
    fold,
    countryName,
    locale,
    limit = 12,
  }: {
    fold: (text: string) => string;
    countryName: (cc: string) => string;
    locale: string;
    limit?: number;
  },
): AreaHit[] {
  if (!typed) return [];
  const words = (text: unknown) =>
    ` ${fold(String(text))
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()}`;
  const want = words(typed);
  const hits: AreaHit[] = [];
  for (const cc of Object.keys(areas.regions)) {
    const lists = areaListsOf(areas, cc, locale);
    if (lists.regions.length < 2) continue;
    const named = (kind: "regions" | "provinces", code: string) =>
      (areas[kind][cc]?.[code] ?? [])
        .slice(0, -1)
        .some((name) => words(name).includes(want));
    for (const [code, name, count] of lists.regions)
      if (named("regions", code))
        hits.push({ code, name, place: countryName(cc), count });
    for (const [code, name, count] of lists.provinces) {
      const region = lists.regions.find(([regionCode]) =>
        code.startsWith(regionCode),
      );
      if (
        !region ||
        provincesOf(region[0], codesIn(lists.provinces)).length < 2 ||
        !named("provinces", code)
      )
        continue;
      hits.push({
        code,
        name,
        place: `${region[1]} · ${countryName(cc)}`,
        count,
      });
    }
  }
  return hits.sort((a, b) => b.count - a.count).slice(0, limit);
}
