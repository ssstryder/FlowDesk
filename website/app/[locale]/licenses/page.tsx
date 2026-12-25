import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/PageHeader";
import licenses from "@/content/licenses.json";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("licenses");

export default async function LicensesPage({ params }: LocaleParams) {
  await readLocale(params);
  const t = await getTranslations("pages.licenses");
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <div className="wrap space-y-16 py-14 lg:py-20">
        {(["app", "core", "site"] as const).map((k) => (
          <section key={k}>
            <h2 className="text-2xl font-semibold tracking-[-0.035em]">{t(k)}</h2>
            <table className="mt-5 w-full max-w-3xl table-fixed text-left text-[0.9375rem]">
              <thead>
                <tr className="border-b border-line2 text-ink3">
                  <th scope="col" className="w-[46%] py-2.5 font-medium">{t("package")}</th>
                  <th scope="col" className="w-[20%] py-2.5 font-medium">{t("version")}</th>
                  <th scope="col" className="py-2.5 font-medium">{t("license")}</th>
                </tr>
              </thead>
              <tbody>
                {licenses[k].map((l) => (
                  <tr key={l.name} className="border-b border-line align-top">
                    <th scope="row" className="py-2.5 pr-3 font-mono text-sm font-normal break-words">{l.name}</th>
                    <td className="py-2.5 pr-3 font-mono text-sm text-ink2">{l.version}</td>
                    <td className="py-2.5 break-words text-ink2">{l.license}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </>
  );
}
