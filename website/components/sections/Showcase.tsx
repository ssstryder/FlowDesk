import { getLocale, getTranslations } from "next-intl/server";
import { ShowcaseTabs } from "@/components/demos/ShowcaseTabs";
import { AppShot, type ShotName } from "@/components/product/AppShot";
import { SectionHeading } from "@/components/ui/SectionHeading";

const VIEWS: ShotName[] = ["dashboard", "organizer", "storage", "duplicates", "automation", "history"];

export async function Showcase() {
  const t = await getTranslations("showcase");
  const locale = await getLocale();
  return (
    <section aria-labelledby="showcase-title" className="py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="showcase-title" title={t("title")} sub={t("sub")} center className="mb-12" />
        <ShowcaseTabs
          label={t("tabs")}
          views={VIEWS.map((id) => ({
            id,
            name: t(`views.${id}.name`),
            text: t(`views.${id}.text`),
            shot: (
              // Phones get a readable crop they can pan, not a shrunken window.
              <div className="-mx-5 overflow-x-auto px-5 pb-10 sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0">
                <AppShot name={id} locale={locale} alt={`FlowDesk: ${t(`views.${id}.name`)}`} sizes="(min-width: 1240px) 1160px, (min-width: 640px) 92vw, 720px" className="w-[720px] sm:w-full" />
              </div>
            ),
          }))}
        />
      </div>
    </section>
  );
}
