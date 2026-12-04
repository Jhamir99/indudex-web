import "server-only";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { titleOf } from "@/features/results";
import { getPathname } from "@/i18n/navigation";
import type { OfferRead } from "./read-offer";

// The page's title and its preview where it is shared (spec FR-2): the offer's title in the page's language and its
// employer, its town; Open Graph with the page's own address on the site (SITE_URL, read at each request). A page
// with no offer on it is kept out of search engines.

const siteUrl = () => process.env.SITE_URL ?? "https://indudex.com";

export async function offerMetadata(
  read: OfferRead,
  locale: Locale,
  id: string,
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "OfferPage" });
  if (read.kind !== "offer") {
    const title =
      read.kind === "gone"
        ? t("metaGone")
        : read.kind === "unknown"
          ? t("metaUnknown")
          : t("metaFailed");
    return { title, robots: { index: false } };
  }
  const { offer } = read;
  const name = titleOf(offer, locale).shown;
  const description = [offer.c, offer.ci || offer.l]
    .filter(Boolean)
    .join(" · ");
  const title = [name, offer.c].filter(Boolean).join(" · ");
  return {
    title: `${title} · Indudex`,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "Indudex",
      locale,
      url: new URL(getPathname({ locale, href: `/offer/${id}` }), siteUrl())
        .href,
    },
  };
}
