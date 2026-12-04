import { api } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

// Every request of the Index to indudex-api (spec FR-6; indudex-api's 005-company-directory): a version's directory,
// a country's register companies, a file of cards, the activities' names. Each file asked for once per version; a
// failure forgotten, so the next ask (Try again, a panel opened again) asks again.

type Schemas = components["schemas"];
export type Companies = Schemas["PublishedCompanies"];
export type RegisterCompanies = Schemas["RegisterCompanies"];
export type CompanyCards = Schemas["PublishedCompanyCards"];
export type Activities = Schemas["Activities"];

const asked = new Map<string, Promise<unknown>>();
function once<T>(
  path: string,
  load: () => Promise<{ data?: T; error?: unknown }>,
): Promise<T> {
  let found = asked.get(path) as Promise<T> | undefined;
  if (!found) {
    found = load().then(({ data, error }) => {
      if (error !== undefined || data === undefined)
        throw new Error(`${path} could not be read`);
      return data;
    });
    asked.set(path, found);
    found.catch(() => asked.delete(path));
  }
  return found;
}
// Tests start each case with nothing asked.
export const forgetFiles = () => asked.clear();

export const directoryFiles = {
  companies: (version: string) =>
    once(`${version}/companies.json`, () =>
      api.GET("/pile/{version}/companies.json", {
        params: { path: { version } },
      }),
    ),
  register: (version: string, cc: string) =>
    once(`${version}/companies/${cc}.json`, () =>
      api.GET("/pile/{version}/companies/{file}", {
        params: { path: { version, file: `${cc}.json` } },
      }),
    ),
  cards: (version: string, file: number) =>
    once(`${version}/cards/${file}.json`, () =>
      api.GET("/pile/{version}/cards/{file}", {
        params: { path: { version, file: `${file}.json` } },
      }),
    ),
  activities: (version: string) =>
    once(`${version}/catalogues/activities.json`, () =>
      api.GET("/pile/{version}/catalogues/{file}", {
        params: { path: { version, file: "activities.json" } },
      }),
    ) as Promise<Activities>,
};
