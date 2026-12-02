"use client";

import { useLocationHash } from "@/shared/use-location-hash";
import { plateFromHash } from "./plate-in-address";

// The plate in the page's address, kept up to date ("" when there is none,
// and while rendering on the server, which never sees the part after `#`).
export function usePlate(): string {
  return plateFromHash(useLocationHash());
}
