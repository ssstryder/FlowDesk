import { CircleCheck, CircleDashed } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { ROADMAP } from "@/content/product-state";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("roadmap");
const COLUMNS = [
  ["planned", CircleDashed, "text-ink3"],
  ["released", CircleCheck, "text-ok-text"],
] as const;

export default async function RoadmapPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = await getTranslations("pages.roadmap");
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="wrap grid gap-14 py-16 lg:grid-cols-[1.4fr_1fr] lg:gap-20 lg:py-20">
        {COLUMNS.map(([key, Icon, tone]) => (
          <section key={key}>
            <h2 className="flex items-center gap-2.5 text-2xl font-semibold tracking-[-0.035em]">
              <Icon size={21} className={tone} aria-hidden />
              {t(key)}
            </h2>
            {key === "released" && <p className="small mt-1 text-ink3">{t("releasedNote")}</p>}
            <ul className="mt-5 divide-y divide-line border-y border-line">
              {ROADMAP[key].map((i) => (
                <li key={i.en} className="py-4 leading-snug">
                  {i[locale]}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
