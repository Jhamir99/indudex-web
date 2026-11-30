"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

// The part of the address after `#` (with the `#`), kept up to date, and empty
// while rendering on the server, which never sees it. Only changes that fire
// `hashchange` are seen: whoever writes the hash with history.replaceState
// (the plate's writePlate, 003) must dispatch that event too.
export function useLocationHash(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
}
