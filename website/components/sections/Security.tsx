import { getTranslations } from "next-intl/server";
import { PrivacyLevels } from "@/components/demos/PrivacyLevels";
import { FileSheet } from "@/components/product/FileIcon";
import { Link } from "@/i18n/navigation";

export async function Security() {
  const t = await getTranslations("security");
  const layers = ["permission", "identity", "journal", "verify"] as const;
  return (
    <section id="security" aria-labelledby="security-title" className="border-t border-line py-24 lg:py-36">
      <div className="wrap">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 id="security-title" className="h2 max-w-[13ch]">
              {t("title")}
            </h2>
            <p className="lede mt-5 max-w-[42ch]">{t("sub")}</p>
            {/* A file behind four panes of glass, one per check. */}
            <figure className="mt-12" aria-label={t("layersLabel")}>
              <div className="relative h-[300px] max-w-[440px] [perspective:1100px]">
                <div className="absolute top-[70px] left-6" aria-hidden>
                  <FileSheet name="contract.pdf" size={104} />
                </div>
                <div aria-hidden>
                  {layers.map((l, i) => (
                    <div
                      key={l}
                      className="absolute h-[218px] w-[40%] max-w-[170px] rounded-2xl border border-line2 bg-[linear-gradient(150deg,color-mix(in_srgb,var(--primary)_16%,transparent),color-mix(in_srgb,var(--secondary)_7%,transparent))] p-3.5 text-right font-mono text-sm text-ink2 shadow-[var(--edge)] backdrop-blur-[1.5px]"
                      style={{ left: `${14 + i * 17}%`, top: 14 + i * 17, transform: "rotateY(-24deg)" }}
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
              </div>
              <figcaption>
                <ol className="mt-2 max-w-[440px] list-decimal space-y-1 pl-5 text-[0.9375rem] text-ink2 marker:font-mono marker:text-sm marker:text-ink3">
                  {layers.map((l) => (
                    <li key={l} className="pl-1.5">
                      {t(`layers.${l}`)}
                    </li>
                  ))}
                </ol>
              </figcaption>
            </figure>
          </div>
          <ul className="divide-y divide-line">
            {(["delete", "overwrite", "protected", "ai", "history", "recovery"] as const).map((k) => (
              <li key={k} className="py-8 first:pt-0">
                <h3 className="text-[1.5rem] leading-tight font-semibold tracking-[-0.03em]">{t(`items.${k}.title`)}</h3>
                <p className="mt-2 max-w-[50ch] text-ink2">{t(`items.${k}.text`)}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-24 border-t border-line pt-16">
          <h3 className="text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.04em]">{t("privacyTitle")}</h3>
          <p className="mt-4 mb-10 max-w-[58ch] text-ink2">{t("privacySub")}</p>
          <PrivacyLevels />
          <Link href="/docs/privacy" className="link mt-8 inline-block font-medium">
            {t("link")}
          </Link>
        </div>
      </div>
    </section>
  );
}
