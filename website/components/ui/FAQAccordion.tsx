import { Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { FaqKey } from "@/content/faq";

/** Native <details>: keyboard, screen readers and find-in-page work without any JavaScript. */
export async function FAQAccordion({ keys, headingLevel: H = "h3" }: { keys: readonly FaqKey[]; headingLevel?: "h2" | "h3" }) {
  const t = await getTranslations("faq.items");
  return (
    <div className="border-t border-line2">
      {keys.map((k) => (
        <details key={k} className="faq group border-b border-line">
          <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 [&::-webkit-details-marker]:hidden">
            <H className="text-lg leading-snug font-medium tracking-[-0.018em]">{t(`${k}.q`)}</H>
            <Plus size={21} aria-hidden className="shrink-0 text-ink3 transition-transform duration-300 ease-flow group-open:rotate-45" />
          </summary>
          <p className="max-w-[64ch] pr-10 pb-6 text-ink2">{t(`${k}.a`)}</p>
        </details>
      ))}
    </div>
  );
}
