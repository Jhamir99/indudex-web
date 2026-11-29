import type { Messages } from "next-intl";

export type NavItem = {
  // A path of this site without its locale prefix, e.g. "/directory".
  href: string;
  // The link's text: a key of the "SiteShell" messages.
  label: keyof Messages["SiteShell"];
  // Shown from the desk layout up only (on a phone the menu has no room).
  wide?: boolean;
};

// The menu's links to the site's pages. Empty until those pages exist: each
// feature that builds one adds its link here (009-about, 010-company-directory),
// so no link leads to a missing page.
export const navItems: NavItem[] = [];
