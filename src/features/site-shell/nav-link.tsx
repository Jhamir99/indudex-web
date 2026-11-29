"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { Link, usePathname } from "@/i18n/navigation";

// A link of the menu, in the brand colour while its page is the one shown.
export function NavLink({
  href,
  wide = false,
  children,
}: {
  href: string;
  wide?: boolean;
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
      )}
    >
      {children}
    </Link>
  );
}
