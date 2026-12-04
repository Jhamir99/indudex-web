"use client";

import { useTranslations } from "next-intl";
import { CvButton, CvLine, type CvReader } from "@/features/cv-reader";
import type { LoadedPile } from "@/features/offer-pile";
import { Button } from "@/shared/ui/button";
import { ExperienceSection } from "../choices/experience-section";
import {
  ContractSection,
  ModeSection,
  PaySection,
  PostedSection,
} from "../choices/more-sections";
import { TickListSection } from "../choices/tick-list-section";
import { WordsBox } from "../choices/words-box";
import { labelOf, languageName } from "@/shared/labels";
import { OccupationsSection } from "../occupations/occupations-section";
import { PlacesSection } from "../places/places-section";
import { type CodeAnswer, CodeRow } from "./code-row";
import { Section } from "./section";
import { setSections, summaries, type Translate } from "./summaries";
import type { Filters } from "./use-filters";

// The filter panel (spec FR-5): the code on top, Read my CV (007) and Clear, then the folding sections, one column on a
// phone and two from tablet width. The places and occupations open at first, as the legacy's did.

export function FilterPanel({
  id,
  filters,
  pile,
  locale,
  leading,
  onCode,
  cv,
}: {
  id: string;
  filters: Filters;
  pile: LoadedPile;
  locale: string;
  leading: readonly string[];
  onCode: (typed: string) => CodeAnswer;
  cv: CvReader;
}) {
  const t = useTranslations("Filters");
  const translate: Translate = (key, values) =>
    t(key as Parameters<typeof t>[0], values);
  const { profile } = filters;
  // The names of the regions and provinces chosen, as each country's lists show them.
  const areaNames = profile.countries.flatMap((cc) => {
    const { regions, provinces } = filters.listsOf(cc);
    return [...regions, ...provinces]
      .filter(([code]) => filters.areas.includes(code))
      .map(([, name]) => name);
  });
  const said = summaries(profile, {
    catalogues: pile.catalogues,
    locale,
    t: translate,
    areaNames,
    rolesText: filters.rolesText,
    noWordsText: filters.noWordsText,
  });
  const set = setSections(profile);
  const languages = pile.catalogues.languages.languages
    .map((language) => ({
      id: language.code,
      name: languageName(language.code, locale),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const degrees = pile.catalogues.degrees.degrees.map((degree) => ({
    id: degree.id,
    name: labelOf(degree, locale),
  }));

  return (
    <div
      id={id}
      className="rounded-lg border border-border bg-background p-4 shadow-pop md:p-6"
    >
      <CodeRow code={filters.code} onCode={onCode} />
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3">
        <CvButton reader={cv} />
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 md:min-h-9"
          onClick={filters.clear}
        >
          {t("clear")}
        </Button>
      </div>
      <div className="pt-1 pb-2">
        <CvLine reader={cv} pile={pile} />
      </div>
      <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
        <Section
          title={t("places")}
          summary={said.places}
          set={set.has("places")}
          defaultOpen
          wide
        >
          <PlacesSection
            filters={filters}
            pile={pile}
            locale={locale}
            leading={leading}
          />
        </Section>
        <Section
          title={t("occupations")}
          summary={said.occupations}
          set={set.has("occupations")}
          defaultOpen
          wide
        >
          <OccupationsSection filters={filters} pile={pile} locale={locale} />
        </Section>
        <Section
          title={t("experienceLevel")}
          summary={said.level}
          set={set.has("level")}
        >
          <ExperienceSection filters={filters} pile={pile} locale={locale} />
        </Section>
        <Section
          title={t("languages")}
          summary={said.languages}
          set={set.has("languages")}
        >
          <TickListSection
            label={t("languages")}
            entries={languages}
            chosen={profile.languages}
            onChange={(chosen) => filters.choose({ languages: chosen })}
          />
        </Section>
        <Section
          title={t("degrees")}
          summary={said.degrees}
          set={set.has("degrees")}
        >
          <TickListSection
            label={t("degrees")}
            entries={degrees}
            chosen={profile.degrees}
            onChange={(chosen) => filters.choose({ degrees: chosen })}
          />
        </Section>
        <Section
          title={t("titleIncludes")}
          summary={said.roles}
          set={set.has("roles")}
        >
          <WordsBox
            label={t("titleIncludes")}
            text={filters.rolesText}
            onText={filters.setRolesText}
            onWords={(roles) => filters.choose({ roles })}
          />
        </Section>
        <Section
          title={t("datePosted")}
          summary={said.posted}
          set={set.has("posted")}
        >
          <PostedSection filters={filters} />
        </Section>
        <Section
          title={t("workMode")}
          summary={said.mode}
          set={set.has("mode")}
        >
          <ModeSection filters={filters} />
        </Section>
        <Section
          title={t("contract")}
          summary={said.contract}
          set={set.has("contract")}
        >
          <ContractSection filters={filters} />
        </Section>
        <Section
          title={t("minimumSalary")}
          summary={said.pay}
          set={set.has("pay")}
        >
          <PaySection filters={filters} />
        </Section>
        <Section
          title={t("titleExcludes")}
          summary={said.exclude}
          set={set.has("exclude")}
        >
          <WordsBox
            label={t("titleExcludes")}
            text={filters.noWordsText}
            onText={filters.setNoWordsText}
            onWords={(noWords) => filters.choose({ noWords })}
          />
        </Section>
      </div>
    </div>
  );
}
