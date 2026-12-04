"use client";

import { TickRow } from "@/shared/ui/tick-row";

// A list of ticks into one field of the plate (spec FR-9): the languages spoken, the degrees held.
export function TickListSection({
  label,
  entries,
  chosen,
  onChange,
}: {
  label: string;
  entries: readonly { id: string; name: string }[];
  chosen: readonly string[];
  onChange: (chosen: string[]) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="max-h-80 overflow-y-auto pr-1"
    >
      {entries.map((entry) => (
        <TickRow
          key={entry.id}
          checked={chosen.includes(entry.id)}
          onChange={(on) =>
            onChange(
              on
                ? [...chosen.filter((id) => id !== entry.id), entry.id]
                : chosen.filter((id) => id !== entry.id),
            )
          }
        >
          {entry.name}
        </TickRow>
      ))}
    </div>
  );
}
