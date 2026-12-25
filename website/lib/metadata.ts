import type { Metadata } from "next";
import { site } from "@/config/product";
import { routing, type Locale } from "@/i18n/routing";

const OG_LOCALE: Record<Locale, string> = { en: "en_US", "pt-PT": "pt_PT" };

/** Title, description, canonical, hreflang and social cards for one page. `path` has no locale: "" or "/docs". */
export function pageMetadata({
  locale,
  path,
  title,
  description,
  ogAlt,
  absoluteTitle,
}: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  ogAlt: string;
  absoluteTitle?: boolean;
}): Metadata {
  const url = `${site.url}/${locale}${path}`;
  const full = absoluteTitle ? title : `${title} — FlowDesk`;
  const image = { url: `/og/${locale}.png`, width: 1200, height: 630, alt: ogAlt };
  return {
    title: full,
    description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, `${site.url}/${l}${path}`])),
        "x-default": `${site.url}/${routing.defaultLocale}${path}`,
      },
    },
    openGraph: { type: "website", siteName: "FlowDesk", title: full, description, url, locale: OG_LOCALE[locale], images: [image] },
    twitter: { card: "summary_large_image", title: full, description, images: [image] },
  };
}
