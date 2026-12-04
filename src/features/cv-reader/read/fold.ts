// Argus v1.11.0's fold (server-bot/text.mjs, as 004's argus/text.ts and indudex-scrapper's shared/kit/fold.ts): accents
// off (only U+0300–U+036F, so ł and ø stay) and lower case. The CV reader folds titles and text as the gate folds an
// advert's title, so both find the same titles.
export const fold = (s: unknown): string =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
