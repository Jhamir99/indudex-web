"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { CvReader } from "./use-cv-reader";

// A CV dropped anywhere on the search page (spec FR-2): a hint while a file is dragged over it, the first file read.
// The hint is for the eyes only: the button is the way in for everyone (spec NFR).
const carriesFiles = (event: DragEvent) =>
  Boolean(event.dataTransfer?.types.includes("Files"));

export function CvDrop({ reader }: { reader: CvReader }) {
  const t = useTranslations("CvReader");
  const [over, setOver] = useState(false);
  const { read } = reader;
  useEffect(() => {
    // dragenter and dragleave fire for every element crossed: count them.
    let depth = 0;
    const enter = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      depth += 1;
      setOver(true);
    };
    const overPage = (event: DragEvent) => {
      if (carriesFiles(event)) event.preventDefault();
    };
    const leave = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setOver(false);
    };
    const drop = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setOver(false);
      const file = event.dataTransfer?.files[0];
      if (file) void read(file);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", overPage);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", overPage);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, [read]);
  if (!over) return null;
  return (
    <div
      aria-hidden="true"
      data-testid="cv-drop"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-6"
    >
      <p className="rounded-lg border-2 border-dashed border-primary px-6 py-8 text-center font-head text-xl text-foreground">
        {t("drop")}
      </p>
    </div>
  );
}
