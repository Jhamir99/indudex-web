"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useAutoPress } from "@/features/results";
import { Link } from "@/i18n/navigation";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { rowKey } from "./panel/row-key";
import type { CompanyRow } from "./rows/companies";
import { isCountry, type Row } from "./rows/list";

// The Index's rows (spec FR-2, FR-3): two columns from tablet width, one on a phone; a country opens its search, a
// company its panel. A stretch of the list is drawn, Show earlier above it (an employer an offer's card asked for is
// drawn from a few rows above it) and Show more under it, pressing itself as the visitor nears it.

const GROUPED = { useGrouping: "always" } as const;

export function DirectoryList({
  rows,
  from,
  to,
  hashOf,
  openKey,
  loading = false,
  onOpen,
  onNear,
  onEarlier,
  onMore,
  rowRef,
}: {
  rows: readonly Row[];
  from: number;
  to: number;
  hashOf: (ccs: readonly string[]) => string;
  openKey: string | null;
  // The open row's card is still being read.
  loading?: boolean;
  onOpen: (row: CompanyRow, element: HTMLElement) => void;
  // A row about to be pressed: its card read ahead.
  onNear: (row: CompanyRow) => void;
  onEarlier: () => void;
  onMore: () => void;
  rowRef?: (key: string, element: HTMLElement | null) => void;
}) {
  const t = useTranslations("Directory");
  const format = useFormatter();
  const number = (n: number) => format.number(n, GROUPED);
  const end = Math.min(rows.length, to);
  const more = useAutoPress(onMore, end < rows.length);
  return (
    <div className="flex flex-col gap-3">
      {from > 0 && (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 self-center md:min-h-9"
          onClick={onEarlier}
        >
          {t("showEarlier", { n: number(from) })}
        </Button>
      )}
      <ol className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
        {rows.slice(from, end).map((row) => {
          if (isCountry(row)) {
            const hash = hashOf([row.cc]);
            return (
              <li
                key={row.cc}
                className="flex items-baseline justify-between gap-3 border-b border-border py-2"
              >
                {hash ? (
                  <Link
                    href={`/${hash}`}
                    className="min-h-11 py-2 underline-offset-2 hover:underline md:min-h-0 md:py-0"
                  >
                    {row.name}
                  </Link>
                ) : (
                  <span>{row.name}</span>
                )}
                <span className="text-muted-foreground tabular-nums">
                  {number(row.count)}
                </span>
              </li>
            );
          }
          const key = rowKey(row);
          const open = openKey === key;
          return (
            <li
              key={key}
              ref={(element) => rowRef?.(key, element)}
              className="border-b border-border"
            >
              <button
                type="button"
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-busy={open && loading ? true : undefined}
                className={cn(
                  "flex min-h-11 w-full items-baseline justify-between gap-3 rounded-sm px-1 py-2 text-left hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  open && "bg-accent",
                )}
                onPointerEnter={() => onNear(row)}
                onTouchStart={() => onNear(row)}
                onFocus={() => onNear(row)}
                onClick={(event) => onOpen(row, event.currentTarget)}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium [overflow-wrap:anywhere]">
                    {row.name}
                  </span>
                  {row.note && (
                    // On an open row's tint the muted colour falls short of 4.5:1 (found by axe).
                    <span
                      className={cn(
                        "text-xs",
                        open ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {row.note}
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "tabular-nums",
                    row.count ? "" : "text-muted-foreground",
                  )}
                >
                  {number(row.count)}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {end < rows.length && (
        <Button
          ref={more}
          type="button"
          variant="outline"
          className="min-h-11 self-center md:min-h-9"
          onClick={onMore}
        >
          {t("showMore", { n: number(rows.length - end) })}
        </Button>
      )}
    </div>
  );
}
