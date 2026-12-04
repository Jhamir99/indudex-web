import { useLocale, useTranslations } from "next-intl";
import { OfferCard } from "@/features/results";
import { Link } from "@/i18n/navigation";
import { cn } from "@/shared/lib/utils";
import { PageHead, TextColumn } from "@/shared/page/page-head";
import { buttonVariants } from "@/shared/ui/button";
import type { OfferRead } from "./read-offer";

// The offer's own page (spec FR-1 to FR-5), rendered on the server: the offer's card as the results draw it, or the
// notice that it has gone, with a search for offers like it; an id no offer has, or a pile that could not be read, say
// so. Every case leads back to the search.

export function OfferPage({ read }: { read: OfferRead }) {
  const t = useTranslations("OfferPage");
  const locale = useLocale();
  const [title, lead] =
    read.kind === "offer"
      ? [t("title"), t("lead")]
      : read.kind === "gone"
        ? [t("goneTitle"), t("goneLead", { title: read.gone.t })]
        : read.kind === "unknown"
          ? [t("unknownTitle"), t("unknownLead")]
          : [t("failedTitle"), t("failedLead")];
  const similar =
    read.kind === "offer" || read.kind === "gone" ? read.similar : "";
  return (
    <TextColumn>
      <PageHead title={title} lead={lead} />
      {read.kind === "offer" && (
        <ul className="m-0 mb-8 list-none p-0">
          <OfferCard
            offer={read.offer}
            locale={locale}
            pile={{
              index: { sources: read.sources },
              catalogues: { degrees: read.degrees },
            }}
          />
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-12">
        {similar && (
          <Link
            href={`/${similar}`}
            className={cn(buttonVariants(), "min-h-11 px-5 md:min-h-9")}
          >
            {t("similar")}
          </Link>
        )}
        <Link
          href="/"
          className="min-h-11 content-center underline-offset-2 hover:underline md:min-h-0"
        >
          {t("backToSearch")}
        </Link>
      </div>
    </TextColumn>
  );
}
