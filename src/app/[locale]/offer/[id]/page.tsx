import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { OfferPage, offerMetadata, readOffer } from "@/features/offer-page";

// An offer by its id, rendered on the server; each page kept ten minutes, as the sources page (011 plan §2).
export const revalidate = 600;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/offer/[id]">): Promise<Metadata> {
  const { locale, id } = await params;
  return offerMetadata(await readOffer(id), locale as Locale, id);
}

export default async function Page({
  params,
}: PageProps<"/[locale]/offer/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale as Locale);
  return <OfferPage read={await readOffer(id)} />;
}
