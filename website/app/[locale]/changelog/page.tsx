import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReleaseCard } from "@/components/ui/ReleaseCard";
import { RELEASES } from "@/content/product-state";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("changelog");

export default async function ChangelogPage({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const t = await getTranslations("pages.changelog");
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")}>
        <Image src="/brand/logo.webp" alt="" width={112} height={112} sizes="112px" className="absolute right-[6vw] bottom-14 hidden lg:block" />
      </PageHeader>
      <div className="wrap pb-20">
        {RELEASES.map((r) => (
          <ReleaseCard key={r.version} release={r} locale={locale} />
        ))}
      </div>
    </>
  );
}
