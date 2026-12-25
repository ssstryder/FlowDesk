import { getTranslations } from "next-intl/server";
import { CustomizePreview } from "@/components/demos/CustomizePreview";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function Customize() {
  const t = await getTranslations("customize");
  return (
    <section id="customize" aria-labelledby="customize-title" className="border-t border-line bg-bg2 py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="customize-title" title={t("title")} sub={t("sub")} className="mb-12" />
        <CustomizePreview />
        <p className="small mt-4 text-ink3">{t("preview")}</p>
      </div>
    </section>
  );
}
