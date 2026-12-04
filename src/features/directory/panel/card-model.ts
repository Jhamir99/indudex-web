import type { Catalogues } from "@/features/offer-pile";
import { payText, type Translate } from "@/features/results";
import type { components } from "@/lib/api/schema";
import { labelOf } from "@/shared/labels";

// What a company's panel says (spec FR-8; the legacy's app/lib/company-card.ts): how many offers it has, what it hires
// for, where, the pay and the work mode its adverts state, its sector and size when a register says them, its careers
// page or website, and a link to all its offers, worked out as a model the panel draws.

export type CompanyCard = components["schemas"]["PublishedCompanyCard"];
export type Activities = components["schemas"]["Activities"];

// A row of the Index: an employer, or a register company with its country and website.
export interface CardItem {
  name: string;
  note?: string;
  country?: string;
  count?: number;
  total?: number;
  town?: string;
  there?: boolean;
  site?: string;
}
// Where the panel's links lead and how it says the places chosen: `where`, the places chosen as the search's address
// takes them (`p`, `a`); `whereName`, the places chosen in words.
export interface CardEnv {
  where?: Record<string, string>;
  whereName?: string;
  families?: Catalogues["families"];
  countryName: (cc: string) => string;
}
// The page's words: the Index's (`t`), the results' (`results`: pay and work modes, as the cards say them).
export interface Say {
  t: Translate;
  results: Translate;
  locale: string;
}
export interface CardModel {
  name: string;
  note: string;
  count: number | null;
  here: string;
  whose: string;
  seeks: { name: string; n: number; share: number; roles: string[] }[];
  facts: { name: string; value: string; note: string }[];
  away: { href: string; text: string } | null;
  // The search page's address after `#`.
  all: { hash: string; text: string } | null;
  notes: string[];
}

const REGISTER_KEYS: Record<string, string> = {
  brreg: "registerBrreg",
  sirene: "registerSirene",
  diba: "registerDiba",
};
// The tables a register's codes are read in: Norway's NACE Rev. 2.1, the Diputació's CNAE-2009, Sirene's NACE Rev. 2;
// a code given only in part is said by its division.
const TABLES: Record<string, (keyof Omit<Activities, "about">)[]> = {
  brreg: ["nace21", "nace"],
  diba: ["cnae", "nace"],
  sirene: ["nace"],
};
// The card's work modes, in its order: remote, hybrid, on-site.
const MODE_KEYS = ["remote", "hybrid", "onsite"] as const;

const numberOf = (locale: string) => (n: number) =>
  new Intl.NumberFormat(locale, { useGrouping: "always" }).format(n);

export function activityName(
  list: Activities | null | undefined,
  code: string | undefined,
  register: string | undefined,
  locale: string,
): string {
  if (!list || !code) return "";
  const entry =
    (TABLES[register ?? ""] ?? ["nace"])
      .map((table) => list[table][code])
      .find(Boolean) ?? list.nace[code.slice(0, 2)];
  return entry ? labelOf(entry, locale) : "";
}

// Norway's register counts the people employed; Sirene gives a band, its lowest figure.
export function sizeText(
  people: number | undefined,
  register: string | undefined,
  { t, locale }: Say,
): string {
  if (!people) return "";
  const n = numberOf(locale)(people);
  return register === "brreg"
    ? t("people", { count: people, n })
    : t("peopleOrMore", { n });
}

const safeUrl = (address: string): string => {
  try {
    const url = new URL(address);
    return /^https?:$/.test(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
};

// What a panel counts: the employer whose offers it leads to, and how many it has today. An employer's count is all
// its offers (its row may count only those in the places chosen); a register company's, its employer's in its town.
export function cardFacts(
  item: CardItem,
  c: CompanyCard,
): { brand: string; count: number } {
  if (!item.country)
    return { brand: item.name, count: item.total ?? item.count ?? 0 };
  return { brand: c.b ?? "", count: c.n ?? 0 };
}

// What an employer hires for: the occupation groups it has most offers in, each with its share of them and its
// occupations among the six it hires most for, in the site's words.
export function seeksOf(
  c: CompanyCard,
  families: Catalogues["families"] | undefined,
  total: number,
  locale: string,
): CardModel["seeks"] {
  if (!families || !c.g) return [];
  const group = (id: string) => families.groups.find((g) => g.id === id);
  const family = (id: string) => families.families.find((f) => f.id === id);
  return c.g.flatMap(([id, n]) => {
    const found = group(id);
    if (!found) return [];
    return [
      {
        name: labelOf(found, locale),
        n,
        share: total ? Math.min(1, n / total) : 0,
        roles: (c.f ?? []).flatMap(([f]) => {
          const occupation = family(f);
          return occupation?.group === id ? [labelOf(occupation, locale)] : [];
        }),
      },
    ];
  });
}

// Where its offers are: the three towns with most, each with its count, and how many more towns; a count stays on its
// town's line, and "and 486 more" on one line.
const together = (text: string) => text.replace(/ /g, " ");
function whereOf(
  c: CompanyCard,
  countryName: (cc: string) => string,
  say: Say,
) {
  if (!c.l?.length) return "";
  const number = numberOf(say.locale);
  const towns = c.l.map(
    ([town, cc, n]) => `${town || countryName(cc)} ${number(n)}`,
  );
  const more = (c.ln ?? 0) - c.l.length;
  if (more > 0) towns.push(together(say.t("andMore", { n: number(more) })));
  return towns.join(" · ");
}

function payOf(c: CompanyCard, total: number, say: Say) {
  if (!c.pay) return null;
  const [low, high, currency, period, stated] = c.pay;
  const number = numberOf(say.locale);
  return {
    value: payText(
      [low, high, currency, period] as Parameters<typeof payText>[0],
      say.locale,
      say.results,
    ),
    note:
      stated < total
        ? say.t("inSomeOffers", { k: number(stated), n: number(total) })
        : "",
  };
}

const modesOf = (c: CompanyCard, say: Say) =>
  c.md
    ? c.md
        .map((n, i) =>
          n
            ? `${say.results(MODE_KEYS[i] as string)} ${numberOf(say.locale)(n)}`
            : "",
        )
        .filter(Boolean)
        .join(" · ")
    : "";

// The register a company's figures come from; for an employer, the register companies that belong to it too.
function notesOf(c: CompanyCard, { t }: Say): string[] {
  const registerName = (register: string) =>
    REGISTER_KEYS[register] ? t(REGISTER_KEYS[register]) : register;
  const notes: string[] = [];
  if (c.r && REGISTER_KEYS[c.r]) notes.push(registerName(c.r));
  const byRegister = new Map<string, string[]>();
  for (const [name, town, register] of c.j ?? [])
    byRegister.set(register, [
      ...(byRegister.get(register) ?? []),
      town ? `${name} (${town})` : name,
    ]);
  for (const [register, names] of byRegister)
    notes.push(
      t("nameList", { name: registerName(register), list: names.join(", ") }),
    );
  return notes;
}

// Everything a panel shows, worked out before anything is drawn.
export function cardModel(
  item: CardItem,
  c: CompanyCard,
  list: Activities | null,
  env: CardEnv,
  say: Say,
): CardModel {
  const { t, locale } = say;
  const number = numberOf(locale);
  const { brand, count } = cardFacts(item, c);
  const page = safeUrl(c.s ?? "");
  const web = safeUrl(c.w ?? item.site ?? "");
  const theirs = Boolean(item.country && brand);
  const pay = item.country ? null : payOf(c, count, say);
  const facts = (
    [
      [t("where"), item.country ? "" : whereOf(c, env.countryName, say)],
      [t("pay"), pay?.value ?? "", pay?.note ?? ""],
      [t("workMode"), item.country ? "" : modesOf(c, say)],
      [t("sector"), activityName(list, c.a, c.r, locale)],
      [t("size"), sizeText(c.p, c.r, say)],
    ] as [string, string, string?][]
  )
    .filter(([, value]) => value)
    .map(([name, value, note = ""]) => ({ name, value, note }));
  // co: the words are the company itself, not words to find anywhere (004's address).
  const hash = `#${new URLSearchParams({ ...env.where, q: brand, co: "1" })}`;
  return {
    name: item.name,
    note: item.note ?? "",
    count: item.country ? null : count,
    here:
      !item.country && item.there && item.count !== count && env.whereName
        ? t("inPlace", { n: number(item.count ?? 0), place: env.whereName })
        : "",
    seeks: item.country ? [] : seeksOf(c, env.families, count, locale),
    facts,
    whose:
      theirs && count
        ? t("hasOffersInTown", {
            count,
            n: number(count),
            name: brand,
            town: item.town ?? "",
          })
        : "",
    away:
      page || web
        ? { href: page || web, text: page ? t("careersPage") : t("website") }
        : null,
    all:
      theirs && count
        ? { hash, text: t("seeOffersOf", { name: brand }) }
        : brand && count
          ? { hash, text: t("seeItsOffers") }
          : null,
    notes: notesOf(c, say),
  };
}
