import { useTranslations } from "next-intl";
import { NavLink } from "../header/nav-link";

// The foot of every page (009-about): the four about pages, so each is a tap away on a phone, where the header has
// room for Contact only.
const LINKS = [
  { href: "/about/privacy", label: "privacy" },
  { href: "/about/sources", label: "sources" },
  { href: "/about/contact", label: "contact" },
  { href: "/about/our-bot", label: "ourBot" },
] as const;

export function SiteFooter() {
  const t = useTranslations("SiteShell");
  return (
    <footer className="mt-12 border-t border-border pt-6">
      <nav aria-label={t("aboutMenu")}>
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          {LINKS.map(({ href, label }) => (
            <li key={href} className="flex">
              <NavLink href={href} block>
                {t(label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
