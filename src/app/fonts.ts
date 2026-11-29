import { Archivo, Barlow, Barlow_Condensed } from "next/font/google";

// The legacy site's three fonts, downloaded at build time and served by this
// site, so no page asks a third party for them. `latin-ext` covers the
// letters of every European language the adverts are written in.

// Text.
export const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

// The brand and the menu's capitals.
export const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
});

// Page titles and counts, set wider with `stretch-display` / `stretch-figure`.
export const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

export const fontVariables = [barlow, barlowCondensed, archivo]
  .map((font) => font.variable)
  .join(" ");
