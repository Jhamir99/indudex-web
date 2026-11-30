import { useTranslations } from "next-intl";
import { Brand } from "../brand/brand";
import { LanguageMenu } from "../language-menu/language-menu";
import { NavLink } from "./nav-link";
import { navItems } from "./nav-items";
import { SkipLink } from "./skip-link";
import { ThemeButton } from "../theme/theme-button";

// The menu every page carries. It fits one line from 320 px wide: the logo
// hides under 360 px and the gaps narrow under 375 px. The language pill and
// the theme button give their padding back to the gaps (negative margins), so
// their contents sit one gap from their neighbours, as in the legacy.
export function SiteHeader() {
  const t = useTranslations("SiteShell");

  return (
    <header>
      <SkipLink>{t("skipToContent")}</SkipLink>
      <nav
        aria-label={t("siteMenu")}
        className="flex items-center gap-2 pt-3.5 min-[375px]:gap-3.5 md:pt-[18px]"
      >
        <Brand />
        {navItems.map((item) => (
          <NavLink key={item.href} href={item.href} wide={item.wide}>
            {t(item.label)}
          </NavLink>
        ))}
        <div className="-mx-2.5">
          <LanguageMenu />
        </div>
        <div className="-mx-2">
          <ThemeButton />
        </div>
      </nav>
    </header>
  );
}
