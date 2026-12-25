import { getTranslations } from "next-intl/server";
import { ChaosToClarity } from "@/components/demos/ChaosToClarity";

export async function BeforeAfter() {
  const t = await getTranslations("chaos");
  return (
    <section aria-labelledby="chaos-title" className="border-y border-line bg-bg2 py-24 lg:py-32">
      <div className="wrap">
        <div className="mb-12 grid items-end gap-5 lg:grid-cols-2">
          <h2 id="chaos-title" className="h2 max-w-[10ch]">
            {t("title")}
          </h2>
          <p className="lede max-w-[44ch] lg:justify-self-end">{t("sub")}</p>
        </div>
        <ChaosToClarity />
      </div>
    </section>
  );
}
