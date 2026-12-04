"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { LoadedPile } from "@/features/offer-pile";
import { Input } from "@/shared/ui/input";
import type { Filters } from "../panel/use-filters";
import { TickRow } from "@/shared/ui/tick-row";
import { familyGroups, specialtiesOf } from "./family-lists";

// The occupations section (spec FR-7): each group's families, a ticked family's specialties, and a search box that
// narrows the rows by name; a ticked row stays listed whatever is typed.

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function OccupationsSection({
  filters,
  pile,
  locale,
}: {
  filters: Filters;
  pile: LoadedPile;
  locale: string;
}) {
  const t = useTranslations("Filters");
  const [typed, setTyped] = useState("");
  const { profile } = filters;
  const words = fold(typed.trim());
  const shows = (name: string, ticked: boolean) =>
    ticked || !words || fold(name).includes(words);

  const groups = familyGroups(pile, profile.countries, profile.families, locale)
    .map((group) => ({
      ...group,
      families: group.families.filter((row) =>
        shows(row.name, profile.families.includes(row.id)),
      ),
    }))
    .filter((group) => group.families.length > 0);
  // "Nothing matches" counts the rows whose names hold what is typed, the specialties shown included; a ticked row
  // stays listed without counting.
  const matched = groups.some((group) =>
    group.families.some(
      (row) =>
        fold(row.name).includes(words) ||
        (profile.families.includes(row.id) &&
          specialtiesOf(pile, row.id, profile.specialties, locale).some(
            (specialty) => fold(specialty.name).includes(words),
          )),
    ),
  );

  const toggleFamily = (id: string, on: boolean) =>
    filters.choose((now) => ({
      families: on
        ? [...now.families.filter((f) => f !== id), id]
        : now.families.filter((f) => f !== id),
    }));
  const toggleSpecialty = (code: string, on: boolean) =>
    filters.choose((now) => ({
      specialties: on
        ? [...now.specialties.filter((s) => s !== code), code]
        : now.specialties.filter((s) => s !== code),
    }));

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        value={typed}
        onChange={(event) => setTyped(event.currentTarget.value)}
        placeholder={t("searchOccupations")}
        aria-label={t("searchOccupations")}
        className="h-11 md:h-9"
      />
      <div className="max-h-96 overflow-y-auto pr-1">
        {groups.map((group) => (
          <div
            key={group.id}
            role="group"
            aria-labelledby={`group-${group.id}`}
            className="mb-3"
          >
            <p
              id={`group-${group.id}`}
              className="mb-1 font-head text-xs tracking-wide text-muted-foreground uppercase"
            >
              {group.name}
            </p>
            {group.families.map((family) => {
              const ticked = profile.families.includes(family.id);
              const specialties = ticked
                ? specialtiesOf(
                    pile,
                    family.id,
                    profile.specialties,
                    locale,
                  ).filter((row) =>
                    shows(row.name, profile.specialties.includes(row.id)),
                  )
                : [];
              return (
                <div key={family.id}>
                  <TickRow
                    checked={ticked}
                    onChange={(on) => toggleFamily(family.id, on)}
                  >
                    {family.name}
                  </TickRow>
                  {specialties.length > 0 && (
                    <div
                      className="ml-7 border-l border-border pl-3"
                      role="group"
                      aria-label={family.name}
                    >
                      {specialties.map((specialty) => (
                        <TickRow
                          key={specialty.id}
                          checked={profile.specialties.includes(specialty.id)}
                          onChange={(on) => toggleSpecialty(specialty.id, on)}
                        >
                          {specialty.name}
                        </TickRow>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
        {words && !matched && (
          <p className="text-sm text-muted-foreground">{t("nothingMatches")}</p>
        )}
      </div>
    </div>
  );
}
