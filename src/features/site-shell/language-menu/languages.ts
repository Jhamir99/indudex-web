import type { Locale } from "next-intl";
import { routing } from "@/i18n/routing";

export type Language = {
  locale: Locale;
  // Each language by its own name, the same on every page: not a message to translate.
  name: string;
  // What the closed menu shows: CAT for Catalan, as it is written in Catalonia.
  code: string;
  // flag-icons' drawing, served from public/flags.
  flag: string;
};

// A Record over Locale, so a locale added to the routing without its entry here is a type error.
const LANGUAGES: Record<Locale, Omit<Language, "locale">> = {
  en: { name: "English", code: "EN", flag: "/flags/gb.svg" },
  es: { name: "Español", code: "ES", flag: "/flags/es.svg" },
  ca: { name: "Català", code: "CAT", flag: "/flags/es-ct.svg" },
};

export function languageOf(locale: Locale): Language {
  return { locale, ...LANGUAGES[locale] };
}

// The menu's order: by their own names, alphabetically (the legacy owner's call of 6 November 2026).
export const languagesByName: Language[] = routing.locales
  .map(languageOf)
  .sort((a, b) => a.name.localeCompare(b.name, "en"));
