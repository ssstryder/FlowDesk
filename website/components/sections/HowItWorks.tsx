import { Check, Download, FileText, FolderPlus, Monitor } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { StepsStory } from "@/components/demos/StepsStory";
import { FileSheet } from "@/components/product/FileIcon";
import { FolderTree } from "@/components/product/FolderTree";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { SectionHeading } from "@/components/ui/SectionHeading";

export async function HowItWorks() {
  const t = await getTranslations("how");
  const c = await getTranslations("cat");
  const places = [
    [Monitor, t("ui.desktop"), "~/Desktop"],
    [Download, t("ui.downloads"), "~/Downloads"],
    [FileText, t("ui.documents"), "~/Documents"],
    [FolderPlus, t("ui.other"), ""],
  ] as const;
  const pick = (
    <GlassPanel className="p-6 sm:p-8">
      <p className="h3 mb-4">{t("ui.pick")}</p>
      <div className="space-y-2">
        {places.map(([Icon, name, path], i) => (
          <div key={name} className={`flex min-h-15 items-center gap-3.5 rounded-xl border px-4 ${i === 1 ? "border-primary bg-primary/12" : "border-line bg-glass"}`}>
            <Icon size={20} strokeWidth={1.7} className={i === 1 ? "text-link" : "text-ink2"} />
            <span className="font-medium">{name}</span>
            <span className="ml-auto font-mono text-sm text-ink3 max-[359px]:hidden">{path}</span>
            {i === 1 && (
              <span className="grid size-6 place-items-center rounded-full bg-[#7c4deb] text-white">
                <Check size={14} strokeWidth={3} />
              </span>
            )}
          </div>
        ))}
      </div>
    </GlassPanel>
  );
  const understand = (
    <GlassPanel className="p-6 sm:p-8">
      <div className="flex items-center gap-7">
        <div className="relative shrink-0 overflow-hidden rounded-xl">
          <FileSheet name="invoice_2026.pdf" size={112} />
          <span className="sweep absolute inset-x-0 top-0 h-1/4 bg-[linear-gradient(transparent,color-mix(in_srgb,var(--secondary)_45%,transparent))]" />
        </div>
        <dl className="min-w-0 flex-1 divide-y divide-line">
          {(["type", "name", "metadata", "context"] as const).map((k) => (
            <div key={k} className="py-2.5">
              <dt className="text-sm text-ink3">{t(`ui.signals.${k}`)}</dt>
              <dd className="font-medium">{t(`ui.signalValues.${k}`)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/50 bg-primary/12 px-4 py-3">
        <span className="font-medium">{t("ui.result")}</span>
        <span className="text-sm text-ok-text">{t("ui.confidence")}</span>
      </div>
    </GlassPanel>
  );
  const enjoy = (
    <GlassPanel className="p-6 sm:p-8">
      <FolderTree
        nodes={[
          {
            name: "Downloads",
            children: [
              { name: c("documents"), children: [{ name: c("invoices"), children: [{ name: "invoice_2026.pdf" }] }, { name: c("work"), children: [{ name: "report.docx" }] }, { name: c("presentations"), children: [] }] },
              { name: c("images"), children: [{ name: c("photos"), children: [] }, { name: c("screenshots"), children: [] }] },
              { name: c("videos"), children: [] },
              { name: c("archives"), children: [] },
              { name: c("installers"), children: [] },
            ],
          },
        ]}
      />
      <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm text-ink2">
        <Check size={16} className="text-ok-text" />
        {t("ui.recorded")}
      </p>
    </GlassPanel>
  );
  const visuals = { choose: pick, understand, enjoy };
  return (
    <section id="how" aria-labelledby="how-title" className="py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="how-title" title={t("title")} className="mb-16 lg:mb-4" />
        <StepsStory steps={(["choose", "understand", "enjoy"] as const).map((k) => ({ title: t(`steps.${k}.title`), text: t(`steps.${k}.text`), visual: visuals[k] }))} />
      </div>
    </section>
  );
}
