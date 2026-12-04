"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { replaceHash } from "@/features/offer-pile";
import type { Translate } from "@/features/results";
import { countryName as nameOfCountry } from "@/shared/labels";
import { countryOfArea } from "@/shared/places/areas";
import { PageHead } from "@/shared/page/page-head";
import { useLocationHash } from "@/shared/use-location-hash";
import { Button } from "@/shared/ui/button";
import { readAddress, writeAddress } from "./data/address";
import { useDirectoryData } from "./data/use-directory-data";
import { DirectoryControls } from "./directory-controls";
import { DirectoryList } from "./directory-list";
import { CardFailed, CompanyPanel } from "./panel/company-panel";
import { PanelLayer } from "./panel/panel-layer";
import { useCompanyPanel } from "./panel/use-company-panel";
import { rowKey } from "./panel/row-key";
import { cardKey } from "./rows/card-key";
import type { CompanyRow } from "./rows/companies";
import { readSearch } from "./rows/index-search";
import { listFor, type Query, type Sort, type View } from "./rows/list";
import { statusText } from "./status-text";
import { usePlaceChoices } from "./use-place-choices";

// The Index (spec FR-1 to FR-6; the legacy's DirectoryPage): every country with today's offers, and every employer
// with the group it hires most for and its place, with the open registers' companies; the fullest first or A to Z; the
// employers of the countries, regions and provinces ticked, or of all. The search box narrows both lists 150 ms after
// the last key, and a country named in it lists that country's employers. The address keeps the view and the places.

const ROWS_A_DRAW = 200;
// The employer an offer's card asked for is drawn a few rows under "Show earlier".
const ABOVE = 4;
const TYPING_PAUSE_MS = 150;
const NO_QUERY: Query = { named: [], words: [], whole: [] };
const GROUPED = { useGrouping: "always" } as const;

export function DirectoryPage() {
  const t = useTranslations("Directory");
  const tResults = useTranslations("Results");
  const locale = useLocale();
  const format = useFormatter();
  const number = (n: number) => format.number(n, GROUPED);
  const countryName = useCallback(
    (cc: string) => (cc === "zz" ? t("remote") : nameOfCountry(cc, locale)),
    [t, locale],
  );
  const together = (ccs: readonly string[]) =>
    new Intl.ListFormat(locale, { type: "conjunction" }).format(
      ccs.map(countryName),
    );
  const data = useDirectoryData(locale, countryName);
  const hash = useLocationHash();
  const asked = readAddress(hash);

  const [sort, setSort] = useState<Sort>("count");
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState<Query>(NO_QUERY);
  const [viewFound, setViewFound] = useState<View | null>(null);
  const [stretch, setStretch] = useState({ from: 0, to: ROWS_A_DRAW });
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typing.current), []);

  const view = viewFound ?? asked.view;
  const remember = (next: View, countries: string[], areas: string[]) =>
    replaceHash(writeAddress({ view: next, countries, areas }));

  // The countries the employers are counted in: the ones the search names, else the ones ticked; and the regions and
  // provinces ticked in them.
  const chosen = query.named.length ? query.named : asked.countries;
  const chosenAreas = asked.areas.filter((code) =>
    chosen.includes(countryOfArea(code)),
  );
  const list = useMemo(
    () =>
      listFor({
        view,
        sort,
        query,
        chosen,
        chosenAreas,
        countries: data.countries,
        companies: data.companies,
        placeText: data.placeText,
        countryName,
        areaName: data.areaName,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chosen and chosenAreas follow query and the address
    [view, sort, query, hash, data, countryName],
  );

  // A newly named country lists its employers; a list the words leave empty gives way to the other when that one has
  // something.
  const search = (text = typed) => {
    if (!data.ready) return;
    const read = readSearch(text, data.gazetteer);
    const fresh = read.named.join() !== query.named.join();
    let next = view;
    if (fresh && read.named.length) next = "companies";
    else if (!read.named.length && read.words.length) {
      const other: View = view === "countries" ? "companies" : "countries";
      const has = (v: View) =>
        listFor({
          view: v,
          sort,
          query: read,
          chosen: asked.countries,
          chosenAreas: asked.areas,
          countries: data.countries,
          companies: data.companies,
          placeText: data.placeText,
          countryName,
          areaName: data.areaName,
        }).length > 0;
      if (!has(view) && has(other)) next = other;
    }
    setQuery(read);
    setViewFound(next);
    setStretch({ from: 0, to: ROWS_A_DRAW });
    if (next !== asked.view) remember(next, asked.countries, asked.areas);
  };

  const places = usePlaceChoices({
    areas: data.areas,
    locale,
    countries: asked.countries,
    codes: asked.areas,
    onChange: (countries, areas) => {
      setStretch({ from: 0, to: ROWS_A_DRAW });
      remember("companies", countries, areas);
    },
  });
  const placeCountries = useMemo(() => {
    const collator = new Intl.Collator(locale);
    return data.countries
      .map((row) => row.cc)
      .filter((cc) => cc !== "zz")
      .sort((a, b) => collator.compare(countryName(a), countryName(b)));
  }, [data.countries, countryName, locale]);
  const placeNames = [
    ...(query.named.length ? query.named : asked.countries).map(countryName),
    ...chosenAreas.map(data.areaName),
  ].join(", ");

  // A company's panel: its links lead to the offers in the places chosen when its row counts them there.
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useCompanyPanel(
    data.pile?.version ?? null,
    (row) => ({
      where: row.there
        ? Object.fromEntries(
            [
              ["p", data.hashOf(chosen).replace(/^#p=/, "")],
              ["a", chosenAreas.join(",")],
            ].filter(([, value]) => value),
          )
        : {},
      whereName: row.there ? placeNames : "",
      families: data.pile?.catalogues.families,
      countryName,
    }),
    {
      t: t as unknown as Translate,
      results: tResults as unknown as Translate,
      locale,
    },
  );
  const { opened } = panel;

  // The employer an offer's card asked for (#employer/<name>), once the employers are in: the whole list in its order,
  // drawn from a few rows above it, its panel open by its row; a name the directory does not hold is searched for.
  // Worked out while drawing (React's way to follow a change), the panel opened by the row's ref once it exists.
  const [askedFor, setAskedFor] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  if (data.loaded && asked.employer && askedFor !== asked.employer) {
    setAskedFor(asked.employer);
    const key = cardKey(asked.employer);
    const at = list.findIndex(
      (row) => !("cc" in row) && !row.country && cardKey(row.name) === key,
    );
    if (at >= 0) {
      const from = Math.max(0, at - ABOVE);
      setStretch({ from, to: from + ROWS_A_DRAW });
      setPending(rowKey(list[at] as CompanyRow));
    } else {
      setTyped(asked.employer);
      setQuery(readSearch(asked.employer, data.gazetteer));
    }
  }
  const rowRef = (key: string, element: HTMLElement | null) => {
    if (!element || key !== pending) return;
    const row = list.find((item) => !("cc" in item) && rowKey(item) === key);
    setPending(null);
    if (!row || "cc" in row) return;
    element.scrollIntoView?.({ block: "center" });
    panel.open(row, element.querySelector("button"));
  };

  const waiting = view === "companies" && !data.loaded;
  const status = data.failed
    ? t("failed", { error: data.failed })
    : !data.ready || waiting
      ? t("loading")
      : statusText({
          view,
          list,
          query,
          typed,
          chosen,
          placeNames,
          t: t as unknown as Translate,
          number,
          together,
        });

  return (
    <div className="flex flex-col gap-4 pb-12">
      <PageHead title={t("title")} lead={t("lead")} tight />
      <DirectoryControls
        typed={typed}
        onType={(text) => {
          setTyped(text);
          clearTimeout(typing.current);
          typing.current = setTimeout(() => search(text), TYPING_PAUSE_MS);
        }}
        onSearch={() => {
          clearTimeout(typing.current);
          search();
        }}
        view={view}
        onView={(next) => {
          setViewFound(next);
          setStretch({ from: 0, to: ROWS_A_DRAW });
          remember(next, asked.countries, asked.areas);
        }}
        sort={sort}
        onSort={(next) => {
          setSort(next);
          setStretch({ from: 0, to: ROWS_A_DRAW });
        }}
        places={places}
        placeCountries={placeCountries}
        regions={data.pile?.regions ?? null}
        placesSaid={placeNames}
        placesWait={query.named.length > 0}
        locale={locale}
      />
      <p
        role="status"
        className="m-0 text-[13px] leading-5 text-muted-foreground"
      >
        {status}
      </p>
      {data.failed && (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 self-start md:min-h-9"
          onClick={data.retry}
        >
          {t("tryAgain")}
        </Button>
      )}
      {data.ready && !waiting && list.length > 0 && (
        <DirectoryList
          rows={list}
          from={Math.min(stretch.from, list.length)}
          to={view === "countries" ? list.length : stretch.to}
          hashOf={data.hashOf}
          openKey={opened?.key ?? null}
          loading={Boolean(opened && !opened.model && !opened.failed)}
          onOpen={(row: CompanyRow, element) => panel.open(row, element)}
          onNear={panel.readAhead}
          onEarlier={() =>
            setStretch((now) => ({
              ...now,
              from: Math.max(0, now.from - ROWS_A_DRAW),
            }))
          }
          onMore={() =>
            setStretch((now) => ({ ...now, to: now.to + ROWS_A_DRAW }))
          }
          rowRef={rowRef}
        />
      )}
      <PanelLayer
        open={Boolean(opened && (opened.model || opened.failed))}
        anchor={opened?.anchor ?? null}
        name={heading}
        returnTo={panel.returnTo}
        onClose={panel.close}
      >
        {opened?.model ? (
          <CompanyPanel model={opened.model} heading={heading} />
        ) : opened?.failed ? (
          <CardFailed
            name={opened.row.name}
            note={opened.row.note}
            heading={heading}
          />
        ) : null}
      </PanelLayer>
    </div>
  );
}
