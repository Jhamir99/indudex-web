"use client";

import Image from "next/image";
import { ChevronDownIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { languageOf, languagesByName, type Language } from "./languages";
import { useLocationHash } from "@/shared/use-location-hash";

function Flag({ language }: { language: Language }) {
  return (
    <Image
      src={language.flag}
      width={20}
      height={15}
      alt=""
      unoptimized
      className="block flex-none rounded-xs ring-1 ring-foreground/15"
    />
  );
}

// The language menu at the end of the nav: the page's flag and code in a pill,
// and a menu with every language by its own name, the current one marked and
// not a link. Another language is the same page in that language, with the
// part of the address after `#` (the visitor's search) kept. The flags of the
// list load only when the menu opens: its content is mounted then.
export function LanguageMenu() {
  const t = useTranslations("SiteShell");
  const current = languageOf(useLocale());
  const pathname = usePathname();
  const hash = useLocationHash();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="gap-1.5 rounded-full px-2.5 font-semibold tracking-brand"
            aria-label={`${t("language")}: ${current.code}`}
          />
        }
      >
        <Flag language={current} />
        {current.code}
        {/* From the desk layout up only: on a phone the menu needs the room. */}
        <ChevronDownIcon aria-hidden className="hidden size-3 md:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-36">
        {languagesByName.map((language) =>
          language.locale === current.locale ? (
            <DropdownMenuItem
              key={language.locale}
              aria-current="true"
              className="gap-2 px-3 py-2 font-semibold"
            >
              <Flag language={language} />
              {language.name}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuLinkItem
              key={language.locale}
              className="gap-2 px-3 py-2 text-n-800"
              render={
                <Link
                  href={`${pathname}${hash}`}
                  locale={language.locale}
                  lang={language.locale}
                />
              }
            >
              <Flag language={language} />
              {language.name}
            </DropdownMenuLinkItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
