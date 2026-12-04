import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/features/site-shell/footer/site-footer";
import { SiteHeader } from "@/features/site-shell/header/site-header";
import { MAIN_ID } from "@/features/site-shell/header/main-id";
import { ThemeProvider } from "@/features/site-shell/theme/theme-provider";
import { routing } from "@/i18n/routing";
import { fontVariables } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  // Lets pages under this layout render statically.
  setRequestLocale(locale);

  return (
    // next-themes sets the theme's class on <html> before React hydrates it.
    <html
      lang={locale}
      className={`${fontVariables} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <ThemeProvider>
            {/* The frame of every page: the menu and the wide pages up to
                1200 px, with 20 px margins on phones and 48 px from 768 px,
                so the brand and the menu stay put from page to page. */}
            <div className="mx-auto w-full max-w-page px-5 pb-10 md:px-12 md:pb-14">
              <SiteHeader />
              {/* Focusable, so the skip link can move the focus here. */}
              <main id={MAIN_ID} tabIndex={-1} className="outline-none">
                {children}
              </main>
              <SiteFooter />
            </div>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
