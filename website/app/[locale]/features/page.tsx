import { CircleCheck, CircleDashed, CircleDot } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { FEATURE_GROUPS, type FeatureStatus } from "@/content/product-state";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("features");
const ICON = { ready: CircleCheck, verify: CircleDot, planned: CircleDashed };
const TONE: Record<FeatureStatus, string> = { ready: "text-ok-text", verify: "text-warn-text", planned: "text-ink3" };

export default async function FeaturesPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = await getTranslations("pages");
  return (
    <>
      <PageHeader title={t("features.title")} intro={t("features.intro")} />
      <div className="wrap divide-y divide-line py-8 lg:py-12">
        {FEATURE_GROUPS.map((g) => (
          <section key={g.title.en} className="grid gap-6 py-12 lg:grid-cols-[1fr_2.2fr]">
            <h2 className="text-3xl font-semibold tracking-[-0.04em]">{g.title[locale]}</h2>
            <ul className="divide-y divide-line">
              {g.items.map((f) => {
                const Icon = ICON[f.status];
                return (
                  <li key={f.name.en} className="grid gap-1 py-4 first:pt-1 sm:grid-cols-[1fr_270px] sm:gap-6">
                    <div>
                      <p className="font-medium">{f.name[locale]}</p>
                      {f.note && <p className="text-[0.9375rem] text-ink2">{f.note[locale]}</p>}
                    </div>
                    <p className={`flex items-start gap-2 text-[0.9375rem] ${TONE[f.status]}`}>
                      <Icon size={17} className="mt-1 shrink-0" aria-hidden />
                      {t(`status.${f.status}`)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
