import { use } from "react";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DirectoryPage } from "@/features/directory";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/directory">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "Directory",
  });
  return { title: t("meta") };
}

export default function Page({ params }: PageProps<"/[locale]/directory">) {
  const { locale } = use(params);
  setRequestLocale(locale as Locale);
  return <DirectoryPage />;
}
