"use client";

import type { MouseEvent } from "react";
import { MAIN_ID } from "./main-id";

// Seen only when the keyboard reaches it: past the menu to the page's main
// content. It moves the focus without going to `#main`, which would replace the
// part of the address after `#` (the visitor's search); without scripts it is a
// plain link to `#main`.
export function SkipLink({ children }: { children: string }) {
  function skip(event: MouseEvent<HTMLAnchorElement>) {
    const main = document.getElementById(MAIN_ID);
    if (!main) return;
    event.preventDefault();
    main.focus();
  }

  return (
    <a
      href={`#${MAIN_ID}`}
      onClick={skip}
      // `not-sr-only` resets the padding, so the padding is set after it, on focus.
      className="sr-only rounded-full bg-primary text-sm text-primary-foreground no-underline focus:not-sr-only focus:absolute focus:top-3 focus:left-5 focus:z-50 focus:px-4 focus:py-2"
    >
      {children}
    </a>
  );
}
