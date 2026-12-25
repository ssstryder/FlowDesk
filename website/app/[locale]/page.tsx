import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { Automation } from "@/components/sections/Automation";
import { BeforeAfter } from "@/components/sections/BeforeAfter";
import { Comparison } from "@/components/sections/Comparison";
import { Customize } from "@/components/sections/Customize";
import { DemoSection } from "@/components/sections/DemoSection";
import { DownloadSection } from "@/components/sections/DownloadSection";
import { Faq } from "@/components/sections/Faq";
import { Features } from "@/components/sections/Features";
import { FinalCta } from "@/components/sections/FinalCta";
import { Hero } from "@/components/sections/Hero";
import { History } from "@/components/sections/History";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Intelligence } from "@/components/sections/Intelligence";
import { MacIntegration } from "@/components/sections/MacIntegration";
import { Platforms } from "@/components/sections/Platforms";
import { Rules } from "@/components/sections/Rules";
import { Security } from "@/components/sections/Security";
import { Showcase } from "@/components/sections/Showcase";
import { Storage } from "@/components/sections/Storage";
import { JsonLd } from "@/components/layout/JsonLd";
import { FAQ_KEYS } from "@/content/faq";
import { pageMetadata } from "@/lib/metadata";
import { readLocale, type LocaleParams } from "@/lib/page";
import { product, site } from "@/config/product";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMetadata({ locale, path: "", title: t("title"), description: t("description"), ogAlt: t("ogAlt"), absoluteTitle: true });
}

export default async function Home({ params }: LocaleParams) {
  const locale = await readLocale(params);
  const m = await getMessages();
  const t = await getTranslations();
  return (
    <NextIntlClientProvider
      messages={{
        common: m.common,
        nav: m.nav,
        cat: m.cat,
        chaos: m.chaos,
        demo: m.demo,
        ai: m.ai,
        storage: m.storage,
        automation: m.automation,
        rules: m.rules,
        security: m.security,
        history: m.history,
        customize: m.customize,
      }}
    >
      <JsonLd
        data={[
          {
            "@type": "SoftwareApplication",
            name: product.name,
            description: t("meta.description"),
            url: `${site.url}/${locale}`,
            image: `${site.url}/brand/icon-512.png`,
            applicationCategory: "UtilitiesApplication",
            operatingSystem: `macOS ${product.minMacOS}+`,
            softwareVersion: product.version,
            inLanguage: ["en", "pt-PT"],
            ...(product.downloadUrl && { downloadUrl: product.downloadUrl }),
          },
          {
            "@type": "FAQPage",
            mainEntity: FAQ_KEYS.map((k) => ({ "@type": "Question", name: t(`faq.items.${k}.q`), acceptedAnswer: { "@type": "Answer", text: t(`faq.items.${k}.a`) } })),
          },
        ]}
      />
      <Hero />
      <Showcase />
      <BeforeAfter />
      <HowItWorks />
      <Features />
      <DemoSection />
      <Intelligence />
      <Storage />
      <Automation />
      <Rules />
      <Security />
      <History />
      <MacIntegration />
      <Customize />
      <Platforms />
      <Comparison />
      <DownloadSection />
      <Faq />
      <FinalCta />
    </NextIntlClientProvider>
  );
}
