import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SourcesPage } from "@/features/about";

// The pile changes every few hours: the page is built again at most every ten minutes (009 plan §3).
export const revalidate = 600;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about/sources">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "About",
  });
  return { title: t("sourcesMeta") };
}

export default async function Page({
  params,
}: PageProps<"/[locale]/about/sources">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  return <SourcesPage />;
}
