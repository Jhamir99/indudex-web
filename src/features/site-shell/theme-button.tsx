"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/shared/ui/button";

// Shows where it leads, as the legacy did: a moon in the light theme, a sun in
// the dark one. Both icons are rendered and CSS shows one, so the right one is
// on screen before the page's scripts run (the theme is only known then).
export function ThemeButton() {
  const t = useTranslations("SiteShell");
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      className="rounded-full"
      aria-label={t("darkMode")}
      aria-pressed={dark}
      title={t("lightOrDark")}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <MoonIcon aria-hidden className="dark:hidden" />
      <SunIcon aria-hidden className="hidden dark:block" />
    </Button>
  );
}
