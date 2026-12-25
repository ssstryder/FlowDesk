import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { FAQAccordion } from "@/components/ui/FAQAccordion";
import { product } from "@/config/product";
import { Link } from "@/i18n/navigation";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("support");

export default async function SupportPage({ params }: LocaleParams) {
  await readLocale(params);
  const t = await getTranslations("pages");
  return (
    <>
      <PageHeader title={t("support.title")} intro={t("support.intro")}>
        <Link href="/docs" className="btn btn-glass btn-lg mt-8">
          {t("docs.title")}
        </Link>
      </PageHeader>
      <div className="wrap grid gap-16 py-16 lg:grid-cols-[1.7fr_1fr] lg:py-20">
        <FAQAccordion headingLevel="h2" keys={["undo", "folder", "delete", "offline", "projects", "upload"]} />
        <section>
          <h2 className="text-2xl font-semibold tracking-[-0.035em]">{t("support.contact")}</h2>
          {product.supportEmail ? (
            <>
              <p className="mt-3 text-ink2">{t("support.contactText")}</p>
              <a href={`mailto:${product.supportEmail}`} className="link mt-4 inline-block font-medium">
                {product.supportEmail}
              </a>
            </>
          ) : (
            <p className="mt-3 text-ink2">{t("support.noContact")}</p>
          )}
        </section>
      </div>
    </>
  );
}
