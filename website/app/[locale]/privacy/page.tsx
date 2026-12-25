import { LegalPage } from "@/components/layout/LegalPage";
import { metadataFor, readLocale, type LocaleParams } from "@/lib/page";

export const generateMetadata = metadataFor("privacy");

export default async function Page({ params }: LocaleParams) {
  return <LegalPage locale={await readLocale(params)} name="privacy" />;
}
