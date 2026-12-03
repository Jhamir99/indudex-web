import { distanceKm, type Offer } from "@/features/offer-pile";
import { countryName } from "@/shared/labels";

// What a card says (spec FR-3 to FR-5; the legacy's app/lib/{i18n,contract}.ts and web/app/lib/countries.ts): the
// title in the page's language, the town line, the pay, the contract, the working time, the years asked and the age.
// Pure: the words come through `t`, the page's messages' `Results`.

export type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

// The title field of each language the site has.
const TITLE_FIELD = { en: "te", es: "ts", ca: "tc" } as const;

// The title in the page's language, the original when it has none; whether it is a translation that differs.
export function titleOf(
  offer: Offer,
  locale: string,
): { shown: string; translated: boolean } {
  const field = TITLE_FIELD[locale as keyof typeof TITLE_FIELD];
  const own = field ? offer[field] : undefined;
  return own
    ? { shown: own, translated: own !== offer.t }
    : { shown: offer.t, translated: false };
}

// Whether the offer's source asks for its offers not to be translated, in a language other than the page's.
export const untranslated = (offer: Offer, locale: string): boolean =>
  Boolean(offer.nt && offer.nt !== locale);

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const ENGLISH = new Intl.DisplayNames(["en"], { type: "region" });

// A town with its country after it, unless the town already names it in this language or in English («Luxembourg»,
// «Monaco», «Den Haag, Netherlands»); a job with no fixed or no stated country, the town alone.
export function townWithCountry(
  town: string,
  cc: string,
  country: string,
): string {
  if (!cc || cc === "xx" || cc === "zz") return town;
  const named = [country, ENGLISH.of(cc.toUpperCase()) ?? ""].some(
    (name) =>
      name &&
      new RegExp(`(?<![\\p{L}])${escape(fold(name))}(?![\\p{L}])`, "u").test(
        fold(town),
      ),
  );
  return named ? town : `${town}, ${country}`;
}

type Spot = { town: string; at?: [number, number] };

// The town and its country, or the country when the offer names no town. A job run in many towns names the town
// nearest the towns typed, and how many more.
export function townLine(
  offer: Offer,
  locale: string,
  typed: readonly { lat: number; lon: number }[],
  t: Translate,
): string {
  const country =
    offer.cc && offer.cc !== "xx" && offer.cc !== "zz"
      ? countryName(offer.cc, locale)
      : "";
  const withCountry = (town: string) =>
    country ? townWithCountry(town, offer.cc, country) : town;
  if (!offer.m?.length) return offer.ci ? withCountry(offer.ci) : country;
  const spots: Spot[] = [
    { town: offer.ci, at: offer.g },
    ...offer.m.map((place): Spot => ({
      town: place[0],
      at: place.length === 3 ? [place[1], place[2]] : undefined,
    })),
  ];
  const away = (spot: Spot) =>
    spot.at && typed.length
      ? Math.min(
          ...typed.map((point) =>
            distanceKm(spot.at as [number, number], [point.lat, point.lon]),
          ),
        )
      : Infinity;
  const nearest = spots.reduce((best, spot) =>
    away(spot) < away(best) ? spot : best,
  ).town;
  const town = nearest ? withCountry(nearest) : country;
  return t("townAndMore", { town, count: spots.length - 1 });
}

const PERIOD_KEYS = {
  y: "payYear",
  m: "payMonth",
  w: "payWeek",
  d: "payDay",
  h: "payHour",
} as const;

// "€3,500–4,500 a month", "up to €60,000 a year" (a top alone: its least is 0): the pay an offer states, in its own
// currency and period; cents only when an hourly pay has them.
export function payText(
  pay: NonNullable<Offer["p"]>,
  locale: string,
  t: Translate,
): string {
  const [least, most, currency, period] = pay;
  const cents =
    period === "h" && !(Number.isInteger(least) && Number.isInteger(most))
      ? 2
      : 0;
  let figures: string;
  try {
    const format = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: cents,
      maximumFractionDigits: cents,
      // Spanish writes 3.500 too, not 3500, as the legacy did.
      useGrouping: "always",
    });
    figures = !least
      ? t("upToPay", { pay: format.format(most) })
      : least === most
        ? format.format(least)
        : format.formatRange(least, most);
  } catch {
    const plain = new Intl.NumberFormat(locale, { useGrouping: "always" });
    figures = `${!least ? t("upToPay", { pay: plain.format(most) }) : least === most ? plain.format(least) : `${plain.format(least)}–${plain.format(most)}`} ${currency}`;
  }
  return t(PERIOD_KEYS[period], { pay: figures });
}

// The contract: its kind's letters, then its months ("t6"). Temporary with its months, the others by their kind.
const KIND_KEYS: Record<string, string> = {
  i: "permanent",
  t: "temporary",
  e: "agencyWork",
  eo: "agencyWorkOption",
  to: "temporaryOption",
  p: "internship",
  a: "freelance",
};
export function contractText(ct: string | undefined, t: Translate): string {
  const kind = String(ct ?? "").replace(/\d+$/, "");
  const months = Number(String(ct ?? "").slice(kind.length));
  const key = KIND_KEYS[kind];
  if (!key) return "";
  return kind === "t" && months
    ? t("temporaryMonths", { count: months })
    : t(key);
}

// The working time: "c" full time, "p" part time with its hours a week ("p20").
export function hoursText(wt: string | undefined, t: Translate): string {
  if (wt === "c") return t("fullTime");
  if (!String(wt ?? "").startsWith("p")) return "";
  const hours = Number(String(wt).slice(1));
  return hours ? t("partTimeHours", { count: hours }) : t("partTime");
}

const DAY_MS = 24 * 60 * 60 * 1000;
const startOf = (now: number) =>
  Date.parse(`${new Date(now).toISOString().slice(0, 10)}T00:00:00Z`);

// How long ago a day was, as job sites put it ("today", "3 days ago", "2 weeks ago"): days for a week, then weeks,
// then months, then years; nothing for a day to come or no day.
export function ageText(
  day: string | undefined,
  locale: string,
  now = Date.now(),
): string {
  if (!day) return "";
  const days = Math.round(
    (startOf(now) - Date.parse(`${day}T00:00:00Z`)) / DAY_MS,
  );
  if (!(days >= 0)) return "";
  const ago = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (days < 7) return ago.format(-days, "day");
  if (days < 30) return ago.format(-Math.floor(days / 7), "week");
  if (days < 365)
    return ago.format(-Math.min(11, Math.floor(days / 30)), "month");
  return ago.format(-Math.floor(days / 365), "year");
}

// A day written out ("14 de noviembre"), with its year only when it is not this one; a day the calendar does not have
// is nothing.
export function dayText(day: string, locale: string, now = Date.now()): string {
  const at = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== day)
    return "";
  const thisYear = day.slice(0, 4) === new Date(now).toISOString().slice(0, 4);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    ...(thisYear ? {} : { year: "numeric" }),
  }).format(at);
}
