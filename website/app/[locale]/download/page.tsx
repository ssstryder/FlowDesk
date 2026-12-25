import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { DownloadCard } from "@/components/sections/DownloadCard";
import { Platforms } from "@/components/sections/Platforms";
import { FAQAccordion } from "@/components/ui/FAQAccordion";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("download");

export default async function DownloadPage({ params }: LocaleParams) {
  await readLocale(params);
  const t = await getTranslations();
  return (
    <>
      <PageHeader title={t("download.title")} />
      <div className="wrap py-16 lg:py-24">
        <DownloadCard />
      </div>
      <Platforms />
      <div className="wrap pb-24">
        <FAQAccordion headingLevel="h2" keys={["folder", "offline", "windows"]} />
      </div>
    </>
  );
}
