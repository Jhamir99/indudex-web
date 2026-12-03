"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

// The visitor's code on top of the panel (spec FR-14; the legacy's CodeRow): every filter packed in one text, to copy
// or paste over. Copy turns its icon into a tick and says so, read out by screen readers; when the browser will not
// copy, the code is selected instead. A code typed over is read when committed (Enter, or leaving the box).

const NOTE_MS = 2000;
export type CodeAnswer = "read" | "cleared" | "unreadable";

export function CodeRow({
  code,
  onCode,
}: {
  code: string;
  onCode: (typed: string) => CodeAnswer;
}) {
  const t = useTranslations("Filters");
  const box = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState(code);
  // A new code from the filters replaces what the box holds.
  const [shownCode, setShownCode] = useState(code);
  if (code !== shownCode) {
    setShownCode(code);
    setTyped(code);
  }
  const [note, setNote] = useState<{ text: string; copied: boolean } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = (text: string, copied = false) => {
    clearTimeout(timer.current);
    setNote({ text, copied });
    timer.current = setTimeout(() => setNote(null), NOTE_MS);
  };

  const commit = () => {
    const value = typed.trim();
    if (value === code) return;
    if (onCode(value) === "unreadable") say(t("codeUnreadable"));
  };
  const copy = async () => {
    const value = typed.trim();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      say(t("copied"), true);
    } catch {
      box.current?.select();
      say(t("copyFailed"));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
      <label
        htmlFor="your-code"
        className="basis-full font-head text-xs tracking-wide text-muted-foreground uppercase md:basis-auto"
      >
        {t("yourCode")}
      </label>
      <Input
        id="your-code"
        ref={box}
        type="text"
        spellCheck={false}
        value={typed}
        placeholder={t("codeEmpty")}
        className="h-11 min-w-0 flex-1 font-mono md:h-9"
        onChange={(event) => setTyped(event.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-11 md:size-9"
        aria-label={t("copyCode")}
        title={t("copyCode")}
        onClick={copy}
      >
        {note?.copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
      <span
        role="status"
        className="basis-full text-sm text-muted-foreground empty:hidden"
      >
        {note?.text ?? ""}
      </span>
      <p className="basis-full text-[13px] leading-5 text-muted-foreground">
        {t("codeHint")}
      </p>
    </div>
  );
}
