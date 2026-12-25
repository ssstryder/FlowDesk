import { getTranslations } from "next-intl/server";
import { LazyHistoryDemo } from "@/components/demos/LazyDemos";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function History() {
  const t = await getTranslations("history");
  return (
    <section id="history" aria-labelledby="history-title" className="border-t border-line bg-bg2 py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="history-title" title={t("title")} sub={t("sub")} className="mb-12" />
        <LazyHistoryDemo />
        <p className="small mt-6 max-w-[76ch] text-ink3">{t("note")}</p>
      </div>
    </section>
  );
}
