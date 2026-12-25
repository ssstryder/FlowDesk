import { getTranslations } from "next-intl/server";
import { product } from "@/config/product";

export async function Platforms() {
  const t = await getTranslations("platforms");
  return (
    <section id="platforms" aria-labelledby="platforms-title" className="border-t border-line py-24 lg:py-32">
      <div className="wrap">
        <h2 id="platforms-title" className="h2 max-w-[12ch]">
          {t("title")}
        </h2>
        <div className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[1.7fr_1fr] lg:gap-20">
          <div>
            <h3 className="text-3xl font-semibold tracking-[-0.04em]">{t("macos")}</h3>
            <p className="mt-3 max-w-[54ch] text-ink2">{t("macText")}</p>
            <dl className="mt-8 border-t border-line2">
              {(
                [
                  ["chip", t("spec.chipValue")],
                  ["min", t("spec.minValue", { version: product.minMacOS })],
                  ["version", t("spec.versionValue", { version: product.version })],
                  ["format", t("spec.formatValue")],
                ] as const
              ).map(([k, value]) => (
                <div key={k} className="grid gap-1 border-b border-line py-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-ink3">{t(`spec.${k}`)}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:border-l lg:border-line lg:pl-12">
            <h3 className="text-3xl font-semibold tracking-[-0.04em] text-ink2">{t("windows")}</h3>
            <p className="mt-3 max-w-[40ch] text-ink2">{t("winText")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
