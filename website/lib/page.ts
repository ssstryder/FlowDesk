import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "./metadata";

export type LocaleParams = { params: Promise<{ locale: Locale }> };

/** Every page starts here: it reads the locale and keeps the route static. */
export async function readLocale(params: LocaleParams["params"]): Promise<Locale> {
  const { locale } = await params;
  setRequestLocale(locale);
  return locale;
}
type MetaPage = "features" | "download" | "changelog" | "roadmap" | "docs" | "support" | "privacy" | "terms" | "licenses";
export const metadataFor =
  (page: MetaPage) =>
  async ({ params }: LocaleParams): Promise<Metadata> => {
    const { locale } = await params;
    const t = await getTranslations({ locale });
    return pageMetadata({
      locale,
      path: `/${page}`,
      title: t(`pages.${page}.title`),
      description: t(`pages.${page}.description`),
      ogAlt: t("meta.ogAlt"),
    });
  };
