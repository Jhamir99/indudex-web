// What indudex-scrapper's crawler says of itself (its src/features/crawl-core/run.ts and
// src/shared/http/bot-signature.ts, the legacy's app/lib/site.ts): the about pages repeat it word for word. Change both
// together, or the bot page describes a crawler that is not the one at the door.
import { CONTACT } from "@/shared/contact";

export { CONTACT };
export const BOT_USER_AGENT =
  "Mozilla/5.0 (compatible; IndudexBot/1.0; +https://indudex.com/about/our-bot)";
export const KEY_DIRECTORY_PATH =
  "/.well-known/http-message-signatures-directory";
export const ROBOTS_LINES = "User-agent: IndudexBot\nDisallow: /";
