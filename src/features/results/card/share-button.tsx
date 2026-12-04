"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, Share2Icon } from "lucide-react";
import { useLocale } from "next-intl";
import type { Offer } from "@/features/offer-pile";
import { getPathname } from "@/i18n/navigation";
import { useResultsWords } from "./use-words";

// Share (spec FR-7): the offer's own page on this site (011's /<locale>/offer/<id>), with its title, employer and town,
// through the device's share menu; where there is none, the link is copied and the icon turns into a tick for two
// seconds, said to screen readers.
const TICK_MS = 2000;

export function ShareButton({ offer, title }: { offer: Offer; title: string }) {
  const t = useResultsWords();
  const locale = useLocale();
  const [note, setNote] = useState<{ text: string; done: boolean } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (text: string, done: boolean) => {
    clearTimeout(timer.current);
    setNote({ text, done });
    timer.current = setTimeout(() => setNote(null), TICK_MS);
  };
  const share = async () => {
    const href = new URL(
      getPathname({ locale, href: `/offer/${offer.id}` }),
      window.location.origin,
    ).href;
    const text = [title, offer.c, offer.ci].filter(Boolean).join(" · ");
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url: href });
      } catch {
        // the visitor closed the menu: nothing to say
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(href);
      say(t("linkCopied"), true);
    } catch {
      say(t("copyFailed"), false);
    }
  };
  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={share}
        aria-label={t("shareOffer", { title })}
        title={t("shareOffer", { title })}
        className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground md:size-9"
      >
        {note?.done ? (
          <CheckIcon aria-hidden="true" className="size-4" />
        ) : (
          <Share2Icon aria-hidden="true" className="size-4" />
        )}
      </button>
      <span role="status" className="sr-only">
        {note?.text ?? ""}
      </span>
    </span>
  );
}
