import { use } from "react";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PrivacyPage } from "@/features/about";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about/privacy">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "About",
  });
  return { title: t("privacyMeta") };
}

export default function Page({ params }: PageProps<"/[locale]/about/privacy">) {
  const { locale } = use(params);
  setRequestLocale(locale as Locale);
  return <PrivacyPage />;
}
