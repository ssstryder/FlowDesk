"use client";
import clsx from "clsx";
import { Check, RotateCcw, Undo2 } from "lucide-react";
import * as m from "motion/react-m";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Motion } from "@/components/animations/Motion";
import { KindIcon } from "@/components/product/FileIcon";
import { kindOf, type CategoryId } from "@/content/files";

const EVENTS = [
  {
    id: "downloads",
    time: "10:42",
    files: [
      { name: "invoice_2026.pdf", from: "~/Downloads", to: "~/Downloads/Documents/Invoices", cat: "invoices" },
      { name: "IMG_4821.jpg", from: "~/Downloads", to: "~/Downloads/Images/Photos", cat: "photos" },
      { name: "video_final.mov", from: "~/Downloads", to: "~/Downloads/Videos", cat: "videos" },
    ],
  },
  { id: "scan", time: "10:38", files: [] },
  {
    id: "documents",
    time: "10:21",
    files: [
      { name: "quarterly_report.docx", from: "~/Documents", to: "~/Documents/Work", cat: "work" },
      { name: "keynote.pptx", from: "~/Documents", to: "~/Documents/Presentations", cat: "presentations" },
    ],
  },
  { id: "rule", time: "09:56", files: [{ name: "invoice_april.pdf", from: "~/Desktop", to: "~/Documents/Finance", cat: "invoices" }] },
] as const satisfies { id: string; time: string; files: readonly { name: string; from: string; to: string; cat: CategoryId }[] }[];
type EventId = (typeof EVENTS)[number]["id"];

export default function HistoryDemo() {
  const t = useTranslations("history");
  const cat = useTranslations("cat");
  const tc = useTranslations("common");
  const [id, setId] = useState<EventId>("downloads");
  const [undone, setUndone] = useState<Partial<Record<EventId, boolean>>>({});
  const event = EVENTS.find((e) => e.id === id)!;
  const back = Boolean(undone[id]);
  return (
    <Motion>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[340px_1fr]" data-testid="history">
        <ol aria-label={t("timeline")} className="relative before:absolute before:inset-y-7 before:left-[27px] before:w-px before:bg-line2">
          {EVENTS.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                aria-pressed={e.id === id}
                onClick={() => setId(e.id)}
                className={clsx("relative flex w-full items-center gap-4 rounded-2xl py-3.5 pr-4 pl-5 text-left transition-colors", e.id === id ? "bg-glass2 ring-1 ring-line2" : "hover:bg-glass")}
              >
                <span aria-hidden className={clsx("size-[15px] shrink-0 rounded-full border-2", undone[e.id] ? "border-link bg-bg" : e.id === id ? "border-primary bg-primary" : "border-line2 bg-bg2")} />
                <span className="font-mono text-sm text-ink3">{e.time}</span>
                <span className={clsx("leading-snug font-medium", undone[e.id] && "text-ink3 line-through")}>{t(`events.${e.id}`)}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="panel flex min-h-[420px] flex-col p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="h3">
              {t(`events.${id}`)} <span className="ml-1.5 font-mono text-sm font-normal text-ink3">{event.time}</span>
            </h3>
            <span role="status" className={clsx("flex items-center gap-1.5 text-sm font-medium", back ? "text-link" : "text-ok-text")}>
              {back ? <Undo2 size={15} aria-hidden /> : <Check size={15} aria-hidden />}
              {back ? t("reverted") : t("completed")}
            </span>
          </div>
          {event.files.length === 0 ? (
            <p className="mt-6 max-w-[48ch] text-ink2">{t("scanText")}</p>
          ) : (
            <>
              <ul className="mt-6 flex-1 divide-y divide-line">
                {event.files.map((f) => (
                  <li key={f.name} className="py-4 first:pt-0">
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 sm:gap-4">
                      {([["from", f.from, back], ["to", f.to, !back]] as const).map(([k, path, here]) => (
                        <div key={k} className={clsx("rounded-xl border p-3 transition-colors", here ? "border-line2 bg-glass" : "border-dashed border-line")}>
                          <p className="truncate text-[0.8125rem] text-ink3">
                            {t(k)} <span className="font-mono">{path}</span>
                          </p>
                          <div className="mt-1.5 h-6">
                            {here && (
                              <m.span layoutId={`history-${f.name}`} className="flex items-center gap-2 font-mono text-sm">
                                <KindIcon kind={kindOf(f.name)} />
                                <span className="truncate">{f.name}</span>
                              </m.span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="small mt-2 text-ink3">
                      {t("category")}: <span className="text-ink2">{cat(f.cat)}</span>
                    </p>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <span className="small text-ink3">{tc("files", { count: event.files.length })}</span>
                <button type="button" className={clsx("btn", back ? "btn-glass" : "btn-primary")} onClick={() => setUndone((u) => ({ ...u, [id]: !back }))}>
                  {back ? <RotateCcw size={16} aria-hidden /> : <Undo2 size={17} aria-hidden />}
                  {back ? t("redo") : t("undo")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Motion>
  );
}
