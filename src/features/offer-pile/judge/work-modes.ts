import type { Mode } from "@/shared/plate/profile";

// Where the work is done: the plate's names and the letter an offer keeps in `w` for each (the legacy's
// app/lib/work-modes.ts).
export const MODE_LETTER = {
  onsite: "o",
  hybrid: "h",
  remote: "r",
} as const satisfies Record<Mode, "o" | "h" | "r">;
