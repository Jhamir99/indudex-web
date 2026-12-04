"use client";

import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { components } from "@/lib/api/schema";
import { type PlaceChoices, PlacePicker } from "@/shared/places/place-picker";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";
import { Input } from "@/shared/ui/input";
import { OptionGroup } from "@/shared/ui/option-group";
import type { Sort, View } from "./rows/list";

// The Index's controls (spec FR-1, FR-4, FR-5): the search box, the view, the order, and the places (shown with the
// companies; waiting, greyed, while the search names a country).
export function DirectoryControls({
  typed,
  onType,
  onSearch,
  view,
  onView,
  sort,
  onSort,
  places,
  placeCountries,
  regions,
  placesSaid,
  placesWait,
  locale,
}: {
  typed: string;
  onType: (text: string) => void;
  onSearch: () => void;
  view: View;
  onView: (view: View) => void;
  sort: Sort;
  onSort: (sort: Sort) => void;
  places: PlaceChoices;
  placeCountries: readonly string[];
  regions: components["schemas"]["PublishedRegions"] | null;
  placesSaid: string;
  placesWait: boolean;
  locale: string;
}) {
  const t = useTranslations("Directory");
  return (
    <div className="flex flex-col gap-3">
      <form
        role="search"
        className="flex h-12 items-center gap-2.5 rounded-full border border-border bg-background px-4 focus-within:ring-3 focus-within:ring-ring/50"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
          (document.activeElement as HTMLElement | null)?.blur();
        }}
      >
        <SearchIcon
          aria-hidden="true"
          className="size-4 flex-none text-muted-foreground"
        />
        <Input
          type="search"
          spellCheck={false}
          autoCapitalize="off"
          enterKeyHint="search"
          placeholder={t("placeholder")}
          aria-label={t("search")}
          value={typed}
          onChange={(event) => onType(event.currentTarget.value)}
          className="h-10 border-0 px-0 shadow-none focus-visible:ring-0"
        />
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <OptionGroup<View>
          label={t("show")}
          options={[
            { value: "countries", label: t("viewCountries") },
            { value: "companies", label: t("viewCompanies") },
          ]}
          value={view}
          onChange={onView}
        />
        <OptionGroup<Sort>
          label={t("order")}
          options={[
            { value: "count", label: t("mostOffers") },
            { value: "name", label: t("aToZ") },
          ]}
          value={sort}
          onChange={onSort}
        />
      </div>
      {view === "companies" && regions && (
        <Collapsible className="rounded-lg border border-border">
          <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left md:min-h-9">
            <span className="font-head text-sm font-semibold tracking-wide uppercase">
              {t("places")}
            </span>
            <span className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              <span className="truncate">{placesSaid}</span>
              <ChevronDownIcon
                aria-hidden="true"
                className="size-4 flex-none transition-transform group-data-[panel-open]:rotate-180"
              />
            </span>
          </CollapsibleTrigger>
          <CollapsibleContent className="px-4 pb-4">
            <fieldset
              disabled={placesWait}
              className="m-0 min-w-0 border-0 p-0 disabled:opacity-60"
            >
              <PlacePicker
                choices={places}
                countries={placeCountries}
                regions={regions}
                locale={locale}
              />
            </fieldset>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
