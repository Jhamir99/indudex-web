import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PageHead, TextColumn } from "@/shared/page/page-head";
import {
  BOT_USER_AGENT,
  CONTACT,
  KEY_DIRECTORY_PATH,
  ROBOTS_LINES,
} from "./site-facts";

// What the crawler is (spec FR-5; the legacy's about/our-bot.tsx), for the sites it reads and the CDNs that check
// bots: its User-Agent names this page.

const link = "underline underline-offset-2";

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 first-of-type:mt-0">
      <h2 className="m-0 font-head text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h2>
      <div className="mt-2 max-w-[60ch] text-[15px] leading-6">{children}</div>
    </section>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="m-0 mt-2 overflow-x-auto rounded-2xl border border-border px-4 py-3 font-mono text-[13px] [overflow-wrap:anywhere] whitespace-pre-wrap">
      {children}
    </pre>
  );
}

export function OurBotPage() {
  const t = useTranslations("About");
  return (
    <TextColumn>
      <PageHead title={t("botTitle")} lead={t("botLead")} />
      <div className="pb-12">
        <Part title="User-Agent">
          <Code>{BOT_USER_AGENT}</Code>
        </Part>
        <Part title={t("botHowTitle")}>
          <p className="m-0">{t("botHow")}</p>
        </Part>
        <Part title={t("botUseTitle")}>
          <p className="m-0">{t("botUse")}</p>
        </Part>
        <Part title={t("botOutTitle")}>
          <p className="m-0">{t("botOut")}</p>
          <Code>{ROBOTS_LINES}</Code>
        </Part>
        <Part title={t("botSignatureTitle")}>
          <p className="m-0">
            {t.rich("botSignature", {
              keys: (chunks) => (
                <a className={link} href={KEY_DIRECTORY_PATH}>
                  {chunks}
                </a>
              ),
            })}
          </p>
        </Part>
        <Part title={t("contactTitle")}>
          <p className="m-0">
            {t.rich("botContact", {
              contact: CONTACT,
              mail: (chunks) => (
                <a className={link} href={`mailto:${CONTACT}`}>
                  {chunks}
                </a>
              ),
            })}
          </p>
        </Part>
      </div>
    </TextColumn>
  );
}
