import { getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { DownloadCard } from "./DownloadCard";

export async function DownloadSection() {
  const t = await getTranslations("download");
  return (
    <section id="download" aria-labelledby="download-title" className="border-t border-line bg-bg2 py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="download-title" title={t("title")} className="mb-12" />
        <DownloadCard />
      </div>
    </section>
  );
}
