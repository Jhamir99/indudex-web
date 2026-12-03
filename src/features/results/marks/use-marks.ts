"use client";

import { useSyncExternalStore } from "react";
import { isOpened, isSeen, subscribeToMarks } from "./marks";

// An offer's marks for its card, read only in the browser: the server's HTML and the first render say nothing is
// marked, so hydration matches (CLAUDE.md: a client component must not render what only the browser knows before
// hydration ends).
export function useSeen(id: string): boolean {
  return useSyncExternalStore(
    subscribeToMarks,
    () => isSeen(id),
    () => false,
  );
}
export function useOpened(id: string): boolean {
  return useSyncExternalStore(
    subscribeToMarks,
    () => isOpened(id),
    () => false,
  );
}
