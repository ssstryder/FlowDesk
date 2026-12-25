import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";

export async function Comparison() {
  const t = await getTranslations("compare");
  const rows = ["classification", "context", "monitoring", "duplicates", "history", "rules", "storage"] as const;
  return (
    <section aria-labelledby="compare-title" className="border-t border-line py-24 lg:py-32">
      <div className="wrap">
        <div className="mb-12 grid items-end gap-5 lg:grid-cols-[1.6fr_1fr]">
          <h2 id="compare-title" className="h2 max-w-[15ch]">
            {t("title")}
          </h2>
          <p className="lede">{t("sub")}</p>
        </div>
        <table className="block w-full text-left md:table">
          <caption className="sr-only">{t("title")}</caption>
          <thead className="hidden md:table-header-group">
            <tr className="border-b border-line2">
              <th scope="col" className="w-[36%] py-4 font-medium text-ink3">{t("capability")}</th>
              <th scope="col" className="w-[28%] py-4 font-medium text-ink3">{t("manual")}</th>
              <th scope="col" className="rounded-t-2xl bg-primary/12 px-6 py-4 font-semibold">FlowDesk</th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {rows.map((r) => (
              <tr key={r} className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-b border-line py-5 md:table-row md:py-0">
                <th scope="row" className="col-span-2 text-lg font-medium tracking-[-0.015em] md:py-5">{t(`rows.${r}.name`)}</th>
                <td className="text-ink2 md:py-5">
                  <span className="block text-sm text-ink3 md:hidden">{t("manual")}</span>
                  {t(`rows.${r}.manual`)}
                </td>
                <td className="font-medium md:bg-primary/12 md:px-6 md:py-5">
                  <span className="block text-sm font-normal text-ink3 md:hidden">FlowDesk</span>
                  <span className="flex items-start gap-2.5">
                    <Check size={18} strokeWidth={2.4} className="mt-1 shrink-0 text-link max-md:hidden" aria-hidden />
                    {t(`rows.${r}.app`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
