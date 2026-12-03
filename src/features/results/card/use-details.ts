"use client";

import { type MouseEvent, useState } from "react";
import { keepOpened } from "../marks/marks";
import { useOpened } from "../marks/use-marks";

// How a card opens and shuts its details (spec FR-6; the legacy's useDetails): the Details button, or a click anywhere
// on the card that is not on a link or a control, does not end a text selection, and is not the second click of a
// double click (W3C's disclosure card). An open card stays open for the tab (FR-8).
export function useDetails(id: string, available: boolean) {
  const remembered = useOpened(id);
  const [touched, setTouched] = useState<boolean | null>(null);
  const open = available && (touched ?? remembered);

  const toggle = () => {
    const next = !open;
    setTouched(next);
    keepOpened(id, next);
  };

  const onCard = (event: MouseEvent<HTMLElement>) => {
    if (!available) return;
    const target = event.target as HTMLElement;
    const picked = window.getSelection?.();
    if (
      target.closest("a, button, input, label, select, textarea") ||
      (picked &&
        !picked.isCollapsed &&
        event.currentTarget.contains(picked.anchorNode)) ||
      event.detail > 1
    )
      return;
    toggle();
  };

  return { open, toggle, onCard };
}
