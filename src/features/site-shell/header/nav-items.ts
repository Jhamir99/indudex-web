import type { Messages } from "next-intl";

export type NavItem = {
  // A path of this site without its locale prefix, e.g. "/directory".
  href: string;
  // The link's text: a key of the "SiteShell" messages.
  label: keyof Messages["SiteShell"];
  // Shown from the desk layout up only (on a phone the menu has no room).
  wide?: boolean;
};

// The menu's links to the site's pages, as the legacy's SiteNav had them: each
// feature that builds one adds its link here (010-company-directory's Index
// first, then 009-about's), so no link leads to a missing page. On a phone only Contact fits; the
// footer carries every about page at every width.
export const navItems: NavItem[] = [
  { href: "/directory", label: "index" },
  { href: "/about/privacy", label: "privacy", wide: true },
  { href: "/about/sources", label: "sources", wide: true },
  { href: "/about/contact", label: "contact" },
];
