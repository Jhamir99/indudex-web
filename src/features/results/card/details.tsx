"use client";

import {
  CalendarIcon,
  ChevronDownIcon,
  GraduationCapIcon,
  LanguagesIcon,
  MapPinIcon,
  WrenchIcon,
} from "lucide-react";
import type { LoadedPile, Offer } from "@/features/offer-pile";
import { labelOf, languageName } from "@/shared/labels";
import { dayText } from "../words/card-words";
import { toolName } from "../words/tools";
import { useResultsWords } from "./use-words";

// An offer's details (spec FR-6): one row per fact, each only when known, with its icon as job sites mark them.

type Row = {
  key: string;
  icon: typeof WrenchIcon;
  name: string;
  value: string | string[];
};

export const hasDetails = (offer: Offer) =>
  Boolean(
    offer.tk?.length ||
    offer.lg?.length ||
    offer.dg?.length ||
    offer.x ||
    offer.m?.length,
  );

export function useDetailRows(
  offer: Offer,
  locale: string,
  degrees: LoadedPile["catalogues"]["degrees"],
): Row[] {
  const t = useResultsWords();
  const rows: Row[] = [];
  const tools = (offer.tk ?? [])
    .map((id) => toolName(id, locale))
    .filter(Boolean);
  if (tools.length)
    rows.push({
      key: "tools",
      icon: WrenchIcon,
      name: t("tools"),
      value: tools,
    });
  if (offer.lg?.length)
    rows.push({
      key: "languages",
      icon: LanguagesIcon,
      name: t("languages"),
      value: offer.lg.map((code) => languageName(code, locale)),
    });
  if (offer.dg?.length)
    rows.push({
      key: "degree",
      icon: GraduationCapIcon,
      name: t("degree"),
      value: offer.dg
        .map((id) => {
          const entry = degrees.degrees.find((degree) => degree.id === id);
          return entry ? labelOf(entry, locale) : id;
        })
        .join(" / "),
    });
  if (offer.m?.length)
    rows.push({
      key: "places",
      icon: MapPinIcon,
      name: t("places"),
      value: [offer.ci, ...offer.m.map((place) => place[0])].filter(Boolean),
    });
  if (offer.x)
    rows.push({
      key: "closes",
      icon: CalendarIcon,
      name: t("closingDate"),
      value: dayText(offer.x, locale),
    });
  return rows;
}

export function DetailsButton({
  open,
  controls,
  title,
  onClick,
}: {
  open: boolean;
  controls: string;
  title: string;
  onClick: () => void;
}) {
  const t = useResultsWords();
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      aria-label={t("detailsOf", { title })}
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-xs text-foreground hover:bg-muted md:min-h-6"
    >
      {t("details")}
      <ChevronDownIcon
        aria-hidden="true"
        className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
      />
    </button>
  );
}

export function DetailRows({ id, rows }: { id: string; rows: Row[] }) {
  return (
    <dl id={id} className="mt-3 grid gap-2 border-t border-border pt-3 text-sm">
      {rows.map(({ key, icon: Icon, name, value }) => (
        <div
          key={key}
          className="grid grid-cols-[auto_1fr] items-start gap-x-2 sm:grid-cols-[10rem_1fr]"
        >
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <Icon aria-hidden="true" className="size-4" />
            {name}
          </dt>
          <dd>
            {Array.isArray(value) ? (
              <ul className="flex flex-wrap gap-x-2">
                {value.map((item, i) => (
                  <li
                    key={i}
                    className="after:ml-2 after:text-muted-foreground after:content-['·'] last:after:content-none"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
