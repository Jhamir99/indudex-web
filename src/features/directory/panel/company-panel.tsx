"use client";

import type { RefObject } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CONTACT } from "@/shared/contact";
import { buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import type { CardModel } from "./card-model";

// A company's panel, drawn whole from its model (spec FR-8; the legacy's CompanyPanel): its name over its row's note,
// today's offers and how many in the places chosen, what it hires for (each group with its count, a bar of its share
// and its occupations), the facts its card gives, its offers on the search page and its careers page or website, the
// registers its figures come from, and how to send a logo (none is shown). Its secondary lines are in the text's own
// colour: the muted one does not reach 4.5:1 on the panel's raised ground in dark mode (found by axe).

const GROUPED = { useGrouping: "always" } as const;
// The panel's dialog is named by the company's name.
export const PANEL_NAME_ID = "company-name";

function Head({
  name,
  note,
  heading,
}: {
  name: string;
  note: string;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <header className="flex flex-col gap-1 pr-8">
      <h2
        ref={heading}
        id={PANEL_NAME_ID}
        tabIndex={-1}
        className="font-wide text-lg font-semibold [overflow-wrap:anywhere] outline-none"
      >
        {name}
      </h2>
      {note && <p className="text-sm text-foreground">{note}</p>}
    </header>
  );
}

export function CompanyPanel({
  model,
  heading,
}: {
  model: CardModel;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const t = useTranslations("Directory");
  const format = useFormatter();
  const number = (n: number) => format.number(n, GROUPED);
  const mail = new URLSearchParams({
    subject: t("logoSubject", { name: model.name }),
    body: t("logoBody"),
  });
  return (
    <div className="flex flex-col gap-4 text-sm">
      <Head name={model.name} note={model.note} heading={heading} />
      {model.count !== null && (
        <div>
          <p className="font-wide text-base">
            {model.count ? (
              <>
                <span className="text-2xl font-semibold tabular-nums">
                  {number(model.count)}
                </span>{" "}
                {model.count === 1 ? t("offer") : t("offers")}
              </>
            ) : (
              <span className="text-foreground">{t("noOffersToday")}</span>
            )}
          </p>
          {model.here && <p className="text-foreground">{model.here}</p>}
        </div>
      )}
      {model.whose && <p>{model.whose}</p>}
      {model.seeks.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="font-head text-xs font-semibold tracking-wide text-foreground uppercase">
            {t("hiring")}
          </h3>
          <ul className="flex flex-col gap-2">
            {model.seeks.map((seek) => (
              <li key={seek.name} className="flex flex-col gap-1">
                <p className="flex justify-between gap-3">
                  <span className="font-medium">{seek.name}</span>
                  <span className="tabular-nums">{number(seek.n)}</span>
                </p>
                <span
                  aria-hidden="true"
                  className="h-1.5 rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{
                      width: `${Math.max(2, Math.round(seek.share * 100))}%`,
                    }}
                  />
                </span>
                {seek.roles.length > 0 && (
                  <p className="text-xs text-foreground">
                    {seek.roles.join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {model.facts.length > 0 && (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
          {model.facts.map((fact) => (
            <div key={fact.name} className="contents">
              <dt className="font-head text-xs font-semibold tracking-wide text-foreground uppercase">
                {fact.name}
              </dt>
              <dd className="m-0">
                {fact.value}
                {fact.note && (
                  <span className="block text-xs text-foreground">
                    {fact.note}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {(model.all || model.away) && (
        <div className="flex flex-wrap items-center gap-3">
          {model.all && (
            <Link
              href={`/${model.all.hash}`}
              className={cn(buttonVariants(), "min-h-11 px-5 md:min-h-9")}
            >
              {model.all.text}
            </Link>
          )}
          {model.away && (
            <a
              href={model.away.href}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-11 content-center underline-offset-2 hover:underline md:min-h-0"
            >
              {model.away.text}
            </a>
          )}
        </div>
      )}
      {model.notes.map((note) => (
        <p key={note} className="text-xs text-foreground">
          {note}
        </p>
      ))}
      <p className="text-xs text-foreground">
        <a
          className="underline-offset-2 hover:underline"
          href={`mailto:${CONTACT}?${mail.toString().replace(/\+/g, "%20")}`}
        >
          {t("logoAsk")}
        </a>
      </p>
    </div>
  );
}

// A panel whose card could not be read says so.
export function CardFailed({
  name,
  note,
  heading,
}: {
  name: string;
  note: string;
  heading: RefObject<HTMLHeadingElement | null>;
}) {
  const t = useTranslations("Directory");
  return (
    <div className="flex flex-col gap-3 text-sm">
      <Head name={name} note={note} heading={heading} />
      <p className="text-foreground">{t("cardFailed")}</p>
    </div>
  );
}
