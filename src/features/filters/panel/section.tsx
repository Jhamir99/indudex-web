"use client";

import type { ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/ui/collapsible";

// A folding section of the panel (spec FR-5): its name, what it has set beside it (so it reads while folded), and a
// mark when something is set. The trigger's name says both, so a screen reader hears what is set too.
export function Section({
  title,
  summary,
  set,
  defaultOpen = false,
  wide = false,
  children,
}: {
  title: string;
  summary: string;
  set: boolean;
  defaultOpen?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Collapsible
      defaultOpen={defaultOpen}
      className={cn("border-b border-border py-1", wide && "md:col-span-2")}
    >
      <CollapsibleTrigger className="group flex min-h-11 w-full items-center gap-2 rounded-md px-1 text-left hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:min-h-9">
        <span
          aria-hidden="true"
          className={cn(
            "size-2 shrink-0 rounded-full",
            set ? "bg-primary" : "bg-transparent",
          )}
        />
        <span className="font-medium">{title}</span>
        {summary && (
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
            · {summary}
          </span>
        )}
        <ChevronDownIcon
          aria-hidden="true"
          className="ml-auto size-4 shrink-0 transition-transform group-data-[panel-open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-1 pt-2 pb-3">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
