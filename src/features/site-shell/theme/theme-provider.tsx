"use client";

import type { ReactNode } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

// Light or dark: the system's setting until the visitor picks one, then that
// choice, kept in this browser's localStorage and nowhere else. next-themes
// puts `light` or `dark` on <html> before the first paint, so there is no
// flash of the other theme.
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
