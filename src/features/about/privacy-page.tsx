import { useTranslations } from "next-intl";
import { SEEN_DAYS } from "@/features/results";
import { PageHead, TextColumn } from "@/shared/page/page-head";
import { ForgetButton } from "./forget-button";
import { CONTACT } from "./site-facts";

// The privacy page (spec FR-2; the legacy's about/privacy.tsx): what the site does with a visitor's data, and who
// serves the pages, and the company Index's names (010).

const outLink = "underline underline-offset-2 hover:text-foreground";

export function PrivacyPage() {
  const t = useTranslations("About");
  return (
    <TextColumn>
      <PageHead title={t("privacyTitle")} lead={t("privacyLead")} />
      <div className="flex max-w-[52ch] flex-col gap-5 pb-12 text-[17px] leading-[26px]">
        <p className="m-0">{t("privacyCv")}</p>
        <p className="m-0">{t("privacyCode")}</p>
        <p className="m-0">{t("privacyCookies")}</p>
        <p className="m-0">{t("privacySeen", { days: SEEN_DAYS })}</p>
        <ForgetButton />
        {/* The Index's names (010), and how to leave it. */}
        <p className="m-0">{t("privacyIndex")}</p>
        <p className="m-0 mt-2 text-[13px] leading-5 text-muted-foreground">
          {t.rich("privacySmall", {
            contact: CONTACT,
            logs: (chunks) => (
              <a
                className={outLink}
                href={t("cloudflarePolicy")}
                rel="noopener noreferrer"
                target="_blank"
              >
                {chunks}
              </a>
            ),
            mail: (chunks) => (
              <a className={outLink} href={`mailto:${CONTACT}`}>
                {chunks}
              </a>
            ),
          })}
        </p>
      </div>
    </TextColumn>
  );
}
