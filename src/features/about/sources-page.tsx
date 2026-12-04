import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { serverApi } from "@/lib/api/server";
import { PageHead, TextColumn } from "@/shared/page/page-head";
import { RebuiltAt } from "./rebuilt-at";
import { CONTACT } from "./site-facts";

// The sources page (spec FR-3; the legacy's about/sources.tsx): the current pile's sources with their licence and
// credit, from indudex-api on the server, so the table is in the page's HTML; then the data and rules the site borrows,
// with credit. With no pile (none published, or the API not answering), it says so and keeps the credits.

export interface SourcesData {
  generatedAt: string;
  offers: number;
  sources: { name: string; url: string; licence: string; credit: string }[];
}

export async function loadSources(): Promise<SourcesData | null> {
  try {
    const { data } = await serverApi().GET("/pile");
    if (!data) return null;
    const { index } = data;
    return {
      generatedAt: index.generated_at,
      offers: index.counts.offers,
      sources: Object.values(index.sources).map((source) => ({
        name: source.name,
        url: source.url ?? "",
        licence: source.licence,
        credit: source.credit ?? "",
      })),
    };
  } catch {
    return null;
  }
}

// A source's link only when it is a web address; its name alone otherwise.
export const webAddress = (url: string) =>
  /^https?:\/\//i.test(url) ? url : null;

const CREDIT_LINKS: Record<string, string> = {
  geonames: "https://www.geonames.org/",
  esco: "https://esco.ec.europa.eu/",
  ons: "https://www.ons.gov.uk/methodology/classificationsandstandards/standardoccupationalclassificationsoc/soc2020/soc2020volume2codingrulesandconventions",
  cbs: "https://www.cbs.nl/nl-nl/onze-diensten/methoden/classificaties/onderwijs-en-beroepen/beroepenclassificatie--isco-en-sbc--",
  ba: "https://statistik.arbeitsagentur.de/",
  bfs: "https://www.bfs.admin.ch/asset/de/23530845",
  baportal: "https://www.arbeitsagentur.de/institutionen/dkz-downloadportal",
  nuts: "https://ec.europa.eu/eurostat/web/nuts",
  brreg: "https://www.brreg.no/",
  sirene:
    "https://www.data.gouv.fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret",
  diba: "https://dadesobertes.diba.cat/datasets/cens-dactivitats-i-establiments",
  firefox: "https://github.com/mozilla/translations",
  aina: "https://huggingface.co/projecte-aina",
};
const CREDITS = [
  "credit1",
  "credit2",
  "credit3",
  "credit4",
  "credit5",
  "credit6",
  "credit7",
  "credit8",
] as const;
const link = "underline underline-offset-2 hover:text-foreground";

export function SourcesView({ pile }: { pile: SourcesData | null }) {
  const t = useTranslations("About");
  const tags = {
    contact: CONTACT,
    mail: (chunks: ReactNode) => (
      <a className={link} href={`mailto:${CONTACT}`}>
        {chunks}
      </a>
    ),
    bot: (chunks: ReactNode) => (
      <Link className={link} href="/about/our-bot">
        {chunks}
      </Link>
    ),
    ...Object.fromEntries(
      Object.entries(CREDIT_LINKS).map(([tag, href]) => [
        tag,
        (chunks: ReactNode) => (
          <a
            className={link}
            href={href}
            rel="noopener noreferrer"
            target="_blank"
          >
            {chunks}
          </a>
        ),
      ]),
    ),
  };
  return (
    <TextColumn>
      <PageHead title={t("sourcesTitle")} lead={t("sourcesLead")} />
      <h2 className="m-0 font-head text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {t("sourcesToday")}
      </h2>
      <p className="m-0 my-3 text-[13px] leading-5 text-muted-foreground">
        {pile ? (
          <RebuiltAt generatedAt={pile.generatedAt} offers={pile.offers} />
        ) : (
          t("sourcesNone")
        )}
      </p>
      {/* A table too wide for a phone scrolls inside its frame, not the page. */}
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-muted text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 font-semibold">
                {t("sourcesSource")}
              </th>
              <th scope="col" className="px-4 py-2 font-semibold">
                {t("sourcesLicence")}
              </th>
            </tr>
          </thead>
          <tbody>
            {pile?.sources.map((source) => {
              const href = webAddress(source.url);
              return (
                <tr
                  key={`${source.name}|${source.url}`}
                  className="border-t border-border align-top"
                >
                  <td className="px-4 py-2">
                    {href ? (
                      <a
                        className={link}
                        href={href}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {source.name}
                      </a>
                    ) : (
                      source.name
                    )}
                  </td>
                  <td className="px-4 py-2">
                    {source.credit
                      ? `${source.licence} · ${source.credit}`
                      : source.licence}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="pb-12">
        {CREDITS.map((key, i) => (
          <p
            key={key}
            className={`m-0 ${i ? "mt-3" : "mt-8"} max-w-[60ch] text-[13px] leading-5 text-muted-foreground`}
          >
            {t.rich(key, tags)}
          </p>
        ))}
      </div>
    </TextColumn>
  );
}

export async function SourcesPage() {
  return <SourcesView pile={await loadSources()} />;
}
