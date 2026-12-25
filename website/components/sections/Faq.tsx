import { getTranslations } from "next-intl/server";
import { FAQAccordion } from "@/components/ui/FAQAccordion";
import { FAQ_KEYS } from "@/content/faq";

export async function Faq() {
  const t = await getTranslations("faq");
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-line py-24 lg:py-36">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <h2 id="faq-title" className="h2 max-w-[10ch] lg:sticky lg:top-28 lg:self-start">
          {t("title")}
        </h2>
        <FAQAccordion keys={FAQ_KEYS} />
      </div>
    </section>
  );
}
