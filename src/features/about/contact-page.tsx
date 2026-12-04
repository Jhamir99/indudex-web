import { useTranslations } from "next-intl";
import { PageHead, TextColumn } from "@/shared/page/page-head";
import { CONTACT } from "./site-facts";

// The contact page (spec FR-4; the legacy's about/contact.tsx): the project's address, large. Its link is written in
// the page's HTML as character references, which bots that collect addresses read less often (the legacy wrote it so
// after its build); and how to take a name off the Index (010).

// Every character as its numeric reference: "a" → "&#97;". The browser reads it back as the address.
export const asReferences = (text: string) =>
  [...text].map((c) => `&#${c.codePointAt(0)};`).join("");

export const mailLink = (address: string) =>
  `<a class="font-wide text-[22px] leading-tight font-semibold [overflow-wrap:anywhere] underline-offset-4 hover:underline md:text-[28px]" href="${asReferences(`mailto:${address}`)}">${asReferences(address)}</a>`;

export function ContactPage() {
  const t = useTranslations("About");
  return (
    <TextColumn>
      <PageHead title={t("contactTitle")} lead={t("contactLead")} />
      <p
        className="m-0"
        dangerouslySetInnerHTML={{ __html: mailLink(CONTACT) }}
      />
      {/* Quiet on purpose: a person named as an employer asks here, and the processor's takedowns do it (010). */}
      <p className="m-0 mt-6 pb-12 text-sm text-muted-foreground">
        {t("contactIndex")}
      </p>
    </TextColumn>
  );
}
