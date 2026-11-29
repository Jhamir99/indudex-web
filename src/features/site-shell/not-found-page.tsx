import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/utils";
import { PageRule, PageTitle, TextColumn } from "@/shared/page/page-head";
import { buttonVariants } from "@/shared/ui/button";

// The page for an address that does not exist, in the language of the prefix
// it is under, as the legacy's: a big 404, what happened, and the way back to
// the first page, where a pasted code brings a search back.
export function NotFoundPage() {
  const t = useTranslations("NotFound");

  return (
    <TextColumn>
      {/* A not-found page cannot export metadata under [locale]; React puts
          this <title> in the document's head. */}
      <title>{t("title")}</title>
      <div className="mt-12 font-wide text-[80px] leading-[.9] font-bold stretch-display tabular-nums md:mt-16 md:text-[112px]">
        404
      </div>
      <PageTitle>{t("heading")}</PageTitle>
      <PageRule />
      <p className="m-0 max-w-[48ch] text-[15px] leading-6">
        {t.rich("back", {
          link: (chunks) => (
            <Link
              href="/"
              className="text-primary underline underline-offset-4"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
      <Link
        href="/"
        className={cn(
          buttonVariants({ size: "lg" }),
          "mt-6 min-h-12 rounded-full px-8 font-semibold no-underline",
        )}
      >
        {t("backToSearch")}
      </Link>
    </TextColumn>
  );
}
