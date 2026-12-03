"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { SearchIcon } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

// The bar on top of the search page (spec FR-2): the words, Search, and beside them what the page adds (the distance,
// the Filters button); under it, a note when a pasted code could not be read.
export function SearchBar({
  typed,
  onType,
  onSearch,
  unreadable,
  children,
}: {
  typed: string;
  onType: (value: string) => void;
  onSearch: () => void;
  unreadable: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations("SearchPage");
  return (
    <form
      role="search"
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch();
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="search"
          value={typed}
          onChange={(event) => onType(event.currentTarget.value)}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          className="h-11 min-w-0 flex-[1_1_16rem] text-base"
        />
        <Button type="submit" className="h-11 gap-2 px-4">
          <SearchIcon aria-hidden="true" />
          {t("search")}
        </Button>
        {children}
      </div>
      <p role="status" className="text-sm text-destructive empty:hidden">
        {unreadable ? t("unreadable") : ""}
      </p>
    </form>
  );
}
