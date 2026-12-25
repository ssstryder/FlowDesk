import { Copy, Eye, Play, Radar, Search, ShieldCheck, Undo2 } from "lucide-react";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { FileSheet } from "@/components/product/FileIcon";
import { Folder } from "@/components/product/Folder";
import { BentoCard } from "@/components/ui/BentoCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatGb } from "@/lib/format";

const CENTER = "absolute inset-0 flex items-center justify-center";
/** Loose files and the folder each one ends up in: position, tilt and travel. */
const LOOSE = [
  { name: "invoice.pdf", left: "7%", top: "12%", r: -9, tx: "min(38vw, 330px)", ty: "10px", d: 0 },
  { name: "IMG_4821.png", left: "21%", top: "30%", r: 11, tx: "min(24vw, 210px)", ty: "44px", d: 0.35 },
  { name: "clip.mov", left: "9%", top: "56%", r: 6, tx: "min(38vw, 330px)", ty: "26px", d: 0.7 },
  { name: "backup.zip", left: "22%", top: "68%", r: -13, tx: "min(26vw, 200px)", ty: "-86px", d: 1.05 },
];

export async function Features() {
  const t = await getTranslations("bento");
  const c = await getTranslations("cat");
  const locale = await getLocale();
  const places = locale === "pt-PT" ? { downloads: "Transferências", documents: "Documentos", desktop: "Ambiente de trabalho" } : { downloads: "Downloads", documents: "Documents", desktop: "Desktop" };
  const row = "flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm";
  return (
    <section id="features" aria-labelledby="features-title" className="border-t border-line py-24 lg:py-36">
      <div className="wrap">
        <SectionHeading id="features-title" title={t("title")} sub={t("sub")} className="mb-14" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <BentoCard wide title={t("organization.title")} text={t("organization.text")} className="sm:col-span-2 lg:col-span-4">
            <div className="absolute inset-0 bg-[radial-gradient(70%_90%_at_78%_40%,var(--glow-1),transparent_70%)]" />
            {LOOSE.map((f) => (
              <span key={f.name} className="cycle-file absolute" style={{ left: f.left, top: f.top, rotate: `${f.r}deg`, "--r": `${f.r}deg`, "--tx": f.tx, "--ty": f.ty, "--d": `${f.d}s` } as CSSProperties}>
                <span className="block max-sm:[zoom:.7]">
                  <FileSheet name={f.name} size={58} />
                </span>
              </span>
            ))}
            <div className="absolute inset-y-0 right-[7%] grid grid-cols-2 place-content-center gap-x-4 gap-y-5 sm:gap-x-8">
              {(["documents", "images", "videos", "archives"] as const).map((k) => (
                <div key={k} className="flex flex-col items-center gap-2 text-sm font-medium">
                  <span className="max-sm:[zoom:.72]">
                    <Folder size={72} />
                  </span>
                  {c(k)}
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard wide title={t("ai.title")} text={t("ai.text")} className="lg:col-span-2">
            <div className={`${CENTER} flex-col gap-4 px-6`}>
              <FileSheet name="scan_0042.pdf" size={76} />
              <svg width="2" height="34" className="overflow-visible">
                <line x1="1" x2="1" y2="34" stroke="var(--link)" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
              </svg>
              <span className="rounded-full border border-primary/60 bg-primary/12 px-4 py-1.5 text-sm font-medium">
                {c("documents")} / {c("university")}
              </span>
            </div>
          </BentoCard>

          <BentoCard title={t("duplicates.title")} text={t("duplicates.text")} className="lg:col-span-2">
            <div className={CENTER}>
              <span className="-mr-5 -rotate-6 transition-[rotate,margin] duration-500 ease-flow group-hover:-mr-12 group-hover:rotate-0">
                <FileSheet name="report.pdf" size={72} />
              </span>
              <span className="rotate-6 transition-[rotate] duration-500 ease-flow group-hover:rotate-0">
                <FileSheet name="report.pdf" size={72} />
              </span>
              <span className="absolute bottom-3 flex items-center gap-1.5 rounded-full border border-line2 bg-raised px-3 py-1 text-xs font-medium">
                <Copy size={13} className="text-warn-text" />
                {t("duplicates.same")}
              </span>
            </div>
          </BentoCard>

          <BentoCard title={t("storage.title")} text={t("storage.text")} className="lg:col-span-2">
            <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 space-y-3">
              {([["videos", 42.8, "#ec4899"], ["images", 24.7, "#0ea5c6"], ["documents", 18.4, "#8b5cf6"]] as const).map(([k, gb, color]) => (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{c(k)}</span>
                    <span className="font-mono text-xs text-ink3">{formatGb(gb, locale)}</span>
                  </div>
                  <div className="grow-x h-2 rounded-r-[4px]" style={{ width: `${(gb / 42.8) * 100}%`, background: color }} />
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard title={t("automation.title")} text={t("automation.text")} className="lg:col-span-2">
            <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 space-y-2">
              {([["downloads", "instant", true], ["documents", "daily", true], ["desktop", "off", false]] as const).map(([name, mode, on]) => (
                <div key={name} className={row}>
                  <span className={on ? "live-dot" : "size-2 rounded-full bg-ink3/50"} />
                  <span className="font-medium">{places[name]}</span>
                  <span className="ml-auto text-ink3">{t(`automation.${mode}`)}</span>
                </div>
              ))}
            </div>
          </BentoCard>

          <BentoCard title={t("rules.title")} text={t("rules.text")} className="lg:col-span-3">
            <div className={`${CENTER} px-6`}>
              <p className="text-xl leading-[1.9] font-medium tracking-[-0.02em] sm:text-2xl">
                <span className="text-ink3">{t("rules.if")}</span> {t("rules.cond")}{" "}
                <span className="rounded-lg border border-line2 bg-surface px-2.5 py-1 font-mono text-[0.8em] tracking-normal text-link">invoice</span>
                <br />
                <span className="text-ink3">{t("rules.then")}</span> {t("rules.act")}{" "}
                <span className="rounded-lg border border-line2 bg-surface px-2.5 py-1 font-mono text-[0.8em] tracking-normal text-link">Documents/Finance</span>
              </p>
            </div>
          </BentoCard>

          <BentoCard title={t("search.title")} text={t("search.text")} className="lg:col-span-3">
            <div className={`${CENTER} px-6`}>
              <div className="w-full max-w-md overflow-hidden rounded-2xl border border-line2 bg-raised shadow-lift">
                <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                  <Search size={18} className="text-ink3" />
                  <span>{t("search.query")}</span>
                  <span className="-ml-2 h-5 w-px bg-link" />
                  <kbd className="ml-auto rounded-md border border-line2 px-1.5 font-mono text-xs text-ink3">⌘K</kbd>
                </div>
                {([["invoice_2026.pdf", "r1"], [t("search.invoiceRule"), "r2"], [c("invoices"), "r3"]] as const).map(([name, kind], i) => (
                  <div key={kind} className={`flex justify-between gap-3 px-4 py-2 text-sm ${i === 0 ? "bg-primary/14" : ""}`}>
                    <span className="truncate font-medium">{name}</span>
                    <span className="shrink-0 text-ink2">{t(`search.${kind}`)}</span>
                  </div>
                ))}
              </div>
            </div>
          </BentoCard>

          <BentoCard title={t("undo.title")} text={t("undo.text")} className="lg:col-span-2">
            <div className="absolute inset-x-6 top-1/2 -translate-y-1/2">
              <div className="relative ml-2 space-y-4 border-l border-line2 pl-6">
                {[["10:42", t("undo.undone")], ["10:38", t("undo.run")]].map(([time, name], i) => (
                  <div key={time} className="relative">
                    <span className={`absolute top-1 -left-[34px] grid size-5 place-items-center rounded-full border ${i ? "border-line2 bg-bg" : "border-transparent bg-[#7c4deb] text-white"}`}>{!i && <Undo2 size={11} strokeWidth={2.6} />}</span>
                    <p className="text-sm font-medium">{name}</p>
                    <p className="text-xs text-ink3">
                      <span className="font-mono">{time}</span>, {t("undo.meta")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </BentoCard>

          <BentoCard title={t("preview.title")} text={t("preview.text")} className="lg:col-span-2">
            <div className={CENTER}>
              <div className="w-40 translate-y-6 rounded-t-xl border border-b-0 border-line2 bg-white p-4 text-[#1b1f33] shadow-lift transition-transform duration-500 ease-flow group-hover:translate-y-2">
                <p className="text-sm font-semibold">{t("preview.doc")}</p>
                <div className="mt-3 space-y-2">
                  {[92, 70, 82].map((w) => (
                    <div key={w} className="h-1.5 rounded-full bg-[#dfe2ee]" style={{ width: `${w}%` }} />
                  ))}
                </div>
                <div className="mt-4 flex justify-between border-t border-[#dfe2ee] pt-2 text-xs font-semibold">
                  <span>{t("preview.total")}</span>
                  <span className="font-mono">€ 184.00</span>
                </div>
                <div className="h-6" />
              </div>
              <span className="absolute top-4 right-5 grid size-9 place-items-center rounded-full border border-line2 bg-raised text-ink2">
                <Eye size={16} />
              </span>
            </div>
          </BentoCard>

          <BentoCard title={t("menubar.title")} text={t("menubar.text")} className="lg:col-span-2">
            <div className="absolute inset-x-0 top-0 flex h-8 items-center justify-end gap-4 border-b border-line bg-glass2 px-5 text-xs text-ink2">
              <Image src="/brand/logo.webp" alt="" width={16} height={16} sizes="16px" />
              <span className="font-mono">14:10</span>
            </div>
            <div className="absolute top-11 right-5 w-60 rounded-2xl border border-line2 bg-raised p-3 shadow-lift">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Radar size={16} className="text-ok-text" />
                {t("menubar.state")}
              </div>
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-line px-3 py-1.5 text-sm">
                {places.downloads}
                <span className="flex items-center gap-1 rounded-md border border-line2 px-2 py-0.5 text-xs">
                  <Play size={10} />
                  {t("menubar.action")}
                </span>
              </div>
            </div>
          </BentoCard>

          <BentoCard title={t("privacy.title")} text={t("privacy.text")} className="lg:col-span-3">
            <div className={`${CENTER} px-6`}>
              <div className="w-full max-w-sm">
                <p className="mb-3 flex items-center gap-2 text-sm text-ink2">
                  <ShieldCheck size={17} className="text-ok-text" />
                  {t("privacy.level")}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((l) => (
                    <span key={l} className={`h-2 rounded-full ${l === 0 ? "bg-ok" : "bg-glass2 ring-1 ring-line"}`} />
                  ))}
                </div>
                <p className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{t("privacy.l0")}</p>
              </div>
            </div>
          </BentoCard>

          <BentoCard title={t("custom.title")} text={t("custom.text")} className="lg:col-span-3">
            <div className={`${CENTER} gap-5 px-6`}>
              {([["#0b0d14", "#1c2030", "#8b5cf6"], ["#eef0f6", "#ffffff", "#0ea5c6"]] as const).map(([bg, card, accent], i) => (
                <div key={bg} className={`h-32 w-44 rounded-xl border border-line2 p-3 transition-transform duration-500 ease-flow ${i ? "translate-y-2 rotate-2 group-hover:rotate-0" : "-translate-y-1 -rotate-2 group-hover:rotate-0"}`} style={{ background: bg }}>
                  <div className="h-2.5 w-12 rounded-full" style={{ background: accent }} />
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="col-span-2 h-9 rounded-md" style={{ background: card }} />
                    <div className="h-9 rounded-md" style={{ background: card }} />
                    <div className="h-9 rounded-md" style={{ background: card }} />
                    <div className="col-span-2 h-9 rounded-md" style={{ background: card }} />
                  </div>
                </div>
              ))}
              <div className="hidden flex-col gap-2.5 sm:flex">
                {["#8b5cf6", "#3b82f6", "#22c55e", "#ec4899"].map((x) => (
                  <span key={x} className="size-5 rounded-full border border-black/20" style={{ background: x }} />
                ))}
              </div>
            </div>
          </BentoCard>
        </div>
      </div>
    </section>
  );
}
