"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { Button } from "@/shared/ui/button";

function noSubscription() {
  return () => {};
}

// Shows where it leads, as the legacy did: a moon in the light theme, a sun in
// the dark one. Both icons are rendered and CSS shows one, so the right one is
// on screen before the page's scripts run (the theme is only known then).
export function ThemeButton() {
  const t = useTranslations("SiteShell");
  const { resolvedTheme, setTheme } = useTheme();
  // next-themes knows a stored choice on the client's first render, but the
  // server did not: reading it before hydration ends would leave the server's
  // aria-pressed in place. `hydrated` is false while hydrating, then true.
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const dark = hydrated && resolvedTheme === "dark";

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
