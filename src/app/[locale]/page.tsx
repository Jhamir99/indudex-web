import { use } from "react";
import type { Locale } from "next-intl";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { PageHead, TextColumn } from "@/shared/page/page-head";

export default function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = use(params);
  setRequestLocale(locale as Locale);

  const t = useTranslations("HomePage");

  return (
    // A placeholder until 008-home builds the first page.
    <TextColumn>
      <PageHead title={t("title")} lead={t("description")} />
    </TextColumn>
  );
}
