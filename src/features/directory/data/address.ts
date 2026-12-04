import { isAreaCode } from "@/shared/places/areas";
import type { View } from "../rows/list";

// The Index's address after `#` (spec FR-5, FR-9; the legacy's readAddress): the view, the countries (two small
// letters) and the areas (#companies/es,fr/ES51), or the employer an offer's card asked for (#employer/<name>). The
// countries view with nothing chosen is the bare page.

export type Asked = {
  view: View;
  countries: string[];
  areas: string[];
  employer: string;
};

export function readAddress(hash: string): Asked {
  const [view, ccs = "", codes = ""] = hash.slice(1).split("/");
  let employer = "";
  if (view === "employer")
    try {
      employer = decodeURIComponent(hash.slice("#employer/".length));
    } catch {
      employer = "";
    }
  return {
    view: view === "companies" || employer ? "companies" : "countries",
    countries: ccs.split(",").filter((cc) => /^[a-z]{2}$/.test(cc)),
    areas: codes.split(",").filter(isAreaCode),
    employer,
  };
}

export function writeAddress({
  view,
  countries,
  areas,
}: Pick<Asked, "view" | "countries" | "areas">): string {
  if (view === "countries" && !countries.length) return "";
  const parts = [view, countries.join(","), areas.join(",")];
  while (parts.length > 1 && !parts.at(-1)) parts.pop();
  return `#${parts.join("/")}`;
}

// The address an offer's card links its employer to.
export const employerAddress = (name: string) =>
  `#employer/${encodeURIComponent(name)}`;
