import { getTranslations } from "next-intl/server";
import { AiPipeline } from "@/components/demos/AiPipeline";
import { Link } from "@/i18n/navigation";

export async function Intelligence() {
  const t = await getTranslations("ai");
  return (
    <section id="ai" aria-labelledby="ai-title" className="border-t border-line bg-bg2 py-24 lg:py-36">
      <div className="wrap">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <h2 id="ai-title" className="h2 max-w-[12ch]">
              {t("title")}
            </h2>
            <p className="lede mt-5">{t("sub")}</p>
          </div>
          <p className="max-w-[52ch] text-ink2">{t("body")}</p>
        </div>
        <div className="mt-14 lg:mt-20">
          <AiPipeline />
        </div>
        <dl className="mt-20 grid gap-x-10 gap-y-8 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-3">
          {(["context", "local", "limits", "cache", "offline", "categories"] as const).map((k) => (
            <div key={k}>
              <dt className="h3">{t(`benefits.${k}.title`)}</dt>
              <dd className="mt-1 text-ink2">{t(`benefits.${k}.text`)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-20 max-w-[860px]">
          <p className="text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.08] font-semibold tracking-[-0.04em]">{t("privacyTitle")}</p>
          <p className="mt-5 max-w-[68ch] text-ink2">{t("privacyText")}</p>
          <Link href="/docs/gemini" className="link mt-5 inline-block font-medium">
            {t("privacyLink")}
          </Link>
        </div>
      </div>
    </section>
  );
}
