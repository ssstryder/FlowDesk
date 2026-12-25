import { getTranslations } from "next-intl/server";
import { LazyRuleBuilder } from "@/components/demos/LazyDemos";

export async function Rules() {
  const t = await getTranslations("rules");
  return (
    <section id="rules" aria-labelledby="rules-title" className="border-t border-line bg-bg2 py-24 lg:py-36">
      <div className="wrap">
        <div className="mb-12 grid items-end gap-5 lg:grid-cols-[1.6fr_1fr]">
          <h2 id="rules-title" className="h2 max-w-[14ch]">
            {t("title")}
          </h2>
          <p className="lede">{t("sub")}</p>
        </div>
        <LazyRuleBuilder />
        <ul className="mt-14 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-5">
          {(["categories", "priorities", "destinations", "folders", "exclusions"] as const).map((k) => (
            <li key={k}>
              <h3 className="font-semibold tracking-[-0.015em]">{t(`points.${k}.title`)}</h3>
              <p className="mt-1 text-[0.9375rem] leading-normal text-ink2">{t(`points.${k}.text`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
