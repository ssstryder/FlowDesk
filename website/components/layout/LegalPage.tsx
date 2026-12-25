import { getTranslations } from "next-intl/server";
import { product } from "@/config/product";
import type { Locale } from "@/i18n/routing";
import { readArticle } from "@/lib/content";
import { PageHeader } from "./PageHeader";

/** Update when a legal text changes. */
const UPDATED = "2026-12-25";

export async function LegalPage({ locale, name }: { locale: Locale; name: "privacy" | "terms" }) {
  const t = await getTranslations("pages.legal");
  const a = await readArticle("legal", locale, name);
  return (
    <>
      <PageHeader title={a.title} intro={a.summary} />
      <div className="wrap py-14 lg:py-20">
        <p className="max-w-[68ch] rounded-2xl border border-warn/50 bg-warn/10 px-5 py-4 text-[0.9688rem]">{t("draft")}</p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: a.html.replaceAll("{version}", product.version) }} />
        <p className="small mt-12 text-ink3">{t("updated", { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(UPDATED)) })}</p>
      </div>
    </>
  );
}
