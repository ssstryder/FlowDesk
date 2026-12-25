import { getTranslations } from "next-intl/server";
import { StorageChart } from "@/components/charts/StorageChart";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function Storage() {
  const t = await getTranslations("storage");
  return (
    <section id="storage" aria-labelledby="storage-title" className="py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="storage-title" title={t("title")} sub={t("sub")} className="mb-12" />
        <StorageChart />
        <p className="small mt-6 max-w-[72ch] text-ink3">{t("note")}</p>
      </div>
    </section>
  );
}
