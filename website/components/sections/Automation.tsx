import { getTranslations } from "next-intl/server";
import { AutomationDay } from "@/components/demos/AutomationDay";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function Automation() {
  const t = await getTranslations("automation");
  return (
    <section id="automation" aria-labelledby="automation-title" className="border-t border-line py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="automation-title" title={t("title")} sub={t("sub")} className="mb-12" />
        <AutomationDay />
        <p className="small mt-5 max-w-[72ch] text-ink3">{t("note")}</p>
      </div>
    </section>
  );
}
