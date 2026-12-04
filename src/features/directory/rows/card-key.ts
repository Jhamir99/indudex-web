import { bucketOf, companyKey } from "@/features/offer-pile";

// The file a company's card is in (the legacy's app/lib/company-key.ts, and indudex-scrapper's companies/cards.ts,
// which files them): the key's hash over 512 files. A register company's key has its country, so "Siemens SA" of
// Madrid does not read Siemens's card.
export const CARD_FILES = 512;
export const cardKey = (name: unknown, country = ""): string =>
  country ? `${country}:${companyKey(name)}` : companyKey(name);
export const cardFile = (key: string): number => bucketOf(key, CARD_FILES);
