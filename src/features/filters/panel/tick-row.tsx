"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { Checkbox } from "@/shared/ui/checkbox";

// One tick of a list: the box and its words, the words naming it (the box is not a native input, so the label is
// tied by aria-labelledby, which every screen reader reads). 44 px tall on a phone, 36 px from tablet width.
export function TickRow({
  checked,
  onChange,
  children,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div
      className={cn("flex min-h-11 items-center gap-3 md:min-h-9", className)}
    >
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next)}
        aria-labelledby={`${id}-words`}
      />
      <label
        id={`${id}-words`}
        htmlFor={id}
        className="min-w-0 flex-1 cursor-pointer text-sm leading-snug"
      >
        {children}
      </label>
    </div>
  );
}
