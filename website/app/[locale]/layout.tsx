import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Analytics } from "@/components/layout/Analytics";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { site } from "@/config/product";
import { routing } from "@/i18n/routing";
import { themeScript } from "@/lib/theme";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: "FlowDesk",
  robots: site.isConfigured ? undefined : { index: false },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#070910" },
    { media: "(prefers-color-scheme: light)", color: "#f5f6fc" },
  ],
};
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("common");
  // Only what the navigation needs. Pages with demonstrations add their own messages.
  const { common, nav } = await getMessages();
  return (
    <html lang={locale} data-theme="dark" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript(site.defaultTheme) }} />
      </head>
      <body>
        <a href="#main" className="btn btn-primary fixed top-3 left-3 z-[60] -translate-y-24 focus:translate-y-0">
          {t("skip")}
        </a>
        <NextIntlClientProvider messages={{ common, nav }}>
          <Navbar />
          <main id="main" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <Footer />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
