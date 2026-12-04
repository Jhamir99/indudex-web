"use client";

import { useEffect, useRef } from "react";
import { land, spin } from "./roll";

// A count that turns while it loads and lands when it is known (roll.ts draws the figures itself: React leaves what
// is inside to it). `text`: the number to show, null while it is not known yet; `guess`: the shape the figures turn
// in until then; the page arrives with "…".
export function RollingNumber({
  text,
  guess,
  className,
}: {
  text: string | null;
  guess?: string;
  className?: string;
}) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (text === null) spin(el.current, guess);
    else land(el.current, text);
  }, [text, guess]);
  return (
    <span
      ref={el}
      className={className}
      dangerouslySetInnerHTML={{ __html: "…" }}
    />
  );
}
