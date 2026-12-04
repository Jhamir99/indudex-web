"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { Link, usePathname } from "@/i18n/navigation";

// A link of the menu, in the brand colour while its page is the one shown. `block`: a 44 px target on a phone (the
// footer's links, which stand alone in a row).
export function NavLink({
  href,
  wide = false,
  block = false,
  children,
}: {
  href: string;
  wide?: boolean;
  block?: boolean;
  children: ReactNode;
}) {
  const current = usePathname() === href;

  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "text-sm no-underline hover:text-primary",
        current ? "text-primary" : "text-foreground",
        wide && "hidden md:inline",
        block && "inline-flex min-h-11 items-center md:min-h-0",
      )}
    >
      {children}
    </Link>
  );
}
