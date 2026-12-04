"use client";

import { FileTextIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import type { CvReader } from "./use-cv-reader";

// "Read my CV" (spec FR-1): the device's file picker behind a button, for a PDF or a text file; disabled until the
// search's offers and catalogues are in. The input is emptied after each choice, so the same file can be read again.
export const ACCEPT = ".pdf,.txt,.md,application/pdf,text/plain,text/markdown";

export function CvButton({ reader }: { reader: CvReader }) {
  const t = useTranslations("CvReader");
  return (
    <label
      className={cn(
        buttonVariants({ variant: "outline" }),
        "min-h-11 cursor-pointer gap-2 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 md:min-h-9",
        !reader.ready && "pointer-events-none opacity-50",
      )}
    >
      <FileTextIcon aria-hidden="true" />
      {t("readMyCv")}
      <input
        type="file"
        accept={ACCEPT}
        className="sr-only"
        disabled={!reader.ready}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void reader.read(file);
        }}
      />
    </label>
  );
}
