"use client";

import { useEffect, useRef, useState } from "react";

// Forty at a time (spec FR-2; the legacy's OfferList and useAutoMore): how many are shown, for this search (`key`: a
// new search starts again at forty, the same one drawn again keeps what Show more opened), and the button pressing
// itself as it comes within a screen of the view.
export const PER_PAGE = 40;

export function useShowMore(key: string) {
  const [shown, setShown] = useState({ key, count: PER_PAGE });
  if (shown.key !== key) setShown({ key, count: PER_PAGE });
  const count = shown.key === key ? shown.count : PER_PAGE;
  return {
    count,
    more: () => setShown((now) => ({ key, count: now.count + PER_PAGE })),
  };
}

// Calls `press` when the element comes within one screen of the view, while `enabled`.
export function useAutoPress(press: () => void, enabled: boolean) {
  const target = useRef<HTMLButtonElement>(null);
  const latest = useRef(press);
  useEffect(() => {
    latest.current = press;
  });
  useEffect(() => {
    const element = target.current;
    if (!enabled || !element || typeof IntersectionObserver !== "function")
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) latest.current();
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled]);
  return target;
}
