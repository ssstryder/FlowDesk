"use client";
import clsx from "clsx";
import { Check, Copy, Eye, FolderCheck, Lock, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useReducer } from "react";
import { Motion } from "@/components/animations/Motion";
import { KindIcon } from "@/components/product/FileIcon";
import { Folder } from "@/components/product/Folder";
import { MacWindow } from "@/components/product/MacWindow";
import { Switch } from "@/components/ui/Switch";
import { DEMO_FILES, kindOf, type CategoryId, type DemoFolder } from "@/content/files";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { track } from "@/lib/analytics";
import { buildPlan, demoReducer, initialDemo, isBusy, report, toMove, type PlanEntry } from "@/lib/demo";
import { formatSize } from "@/lib/format";

const FOLDERS: DemoFolder[] = ["downloads", "desktop", "documents"];

export default function InteractiveDemo() {
  const t = useTranslations("demo");
  const tc = useTranslations("common");
  const cat = useTranslations("cat");
  const reduced = useReducedMotion();
  const [s, dispatch] = useReducer(demoReducer, initialDemo);

  useEffect(() => {
    if (s.phase === "scanning") {
      const id = setTimeout(() => dispatch({ type: "scanned" }), reduced ? 0 : 1500);
      return () => clearTimeout(id);
    }
    if (s.phase === "organizing") {
      const id = setTimeout(() => dispatch({ type: "moveNext" }), reduced ? 0 : 260);
      return () => clearTimeout(id);
    }
    if (s.phase === "done") track("demo_completed");
  }, [s.phase, s.moved.length, reduced]);

  const files = DEMO_FILES[s.folder];
  const entries: PlanEntry[] = s.plan.length ? s.plan : buildPlan(files, false);
  const loose = entries.filter((e) => !s.moved.includes(e.file.id));
  const groups = new Map<CategoryId, PlanEntry[]>();
  for (const e of entries) if (s.moved.includes(e.file.id)) groups.set(e.category, [...(groups.get(e.category) ?? []), e]);
  const r = report(s);
  const folderName = t(`folder.${s.folder}`);
  const status = s.undone
    ? t("status.undone", { folder: folderName })
    : s.phase === "idle"
      ? t("status.idle", { count: files.length, folder: folderName })
      : t(`status.${s.phase}`, { moved: r.moved, categories: r.categories });
  const planned = s.phase === "preview" || s.phase === "organizing";

  return (
    <Motion>
      <div role="group" aria-label={t("label")} data-testid="demo" data-phase={s.phase}>
        <MacWindow title={t("window")}>
          <div className="grid lg:grid-cols-[248px_1fr]">
            <div className="flex flex-col gap-6 border-b border-line bg-bg2 p-4 lg:border-r lg:border-b-0 lg:p-5">
              <fieldset disabled={isBusy(s)}>
                <legend className="mb-2 text-sm font-medium text-ink2">{t("folders")}</legend>
                <div className="flex gap-1 lg:flex-col">
                  {FOLDERS.map((f) => (
                    <label
                      key={f}
                      className={clsx(
                        "relative flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-[10px] px-2.5 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-link lg:justify-start lg:text-base",
                        s.folder === f ? "bg-glass2 text-ink ring-1 ring-line2" : "text-ink2 hover:text-ink",
                      )}
                    >
                      <input type="radio" name="demo-folder" checked={s.folder === f} onChange={() => dispatch({ type: "selectFolder", folder: f })} className="absolute inset-0 cursor-pointer opacity-0" />
                      <span className="hidden sm:block">
                        <Folder size={24} />
                      </span>
                      <span className="truncate">{t(`folder.${f}`)}</span>
                      <span className="ml-auto hidden font-mono text-xs text-ink3 lg:block">{DEMO_FILES[f].length}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[0.9375rem] font-medium">{t("ai")}</span>
                  <Switch checked={s.ai} onChange={(on) => dispatch({ type: "setAi", on })} label={t("ai")} disabled={isBusy(s) || s.phase === "done"} />
                </div>
                <p className="small mt-1 text-ink3">{t("aiHint")}</p>
              </div>
              {s.phase === "done" && (
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-5 lg:mt-auto lg:grid-cols-1" aria-label={t("report")} data-testid="demo-report">
                  {(
                    [
                      ["rMoved", r.moved],
                      ["rCategories", r.categories],
                      ["rProtected", r.protected],
                      ["rDuplicates", r.duplicates],
                      ...(s.ai ? ([["rAi", r.ai]] as const) : []),
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-2">
                      <dt className="text-sm text-ink2">{t(k)}</dt>
                      <dd className="font-mono font-medium tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <div className="flex min-w-0 flex-col">
              <div className="min-h-[600px] flex-1 p-4 sm:min-h-[430px] sm:p-5">
                {loose.length > 0 ? (
                  <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {loose.map((e, i) => (
                      <FileCard key={`${s.folder}-${e.file.id}`} entry={e} planned={planned} scanning={s.phase === "scanning"} index={i} destination={cat(e.category)} />
                    ))}
                  </ul>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-ok-text">
                    <FolderCheck size={17} aria-hidden />
                    {t("empty")}
                  </p>
                )}
                {groups.size > 0 && (
                  <ul className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="demo-groups">
                    <AnimatePresence>
                      {[...groups].map(([id, items]) => (
                        <m.li key={id} layout initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="rounded-xl border border-line bg-glass p-3">
                          <div className="mb-2 flex items-center gap-2.5 font-medium">
                            <Folder size={26} />
                            {cat(id)}
                            <span className="ml-auto font-mono text-xs font-normal text-ink3">{items.length}</span>
                          </div>
                          <ul className="space-y-1">
                            {items.map((e) => (
                              <m.li key={e.file.id} layoutId={e.file.id} className="flex items-center gap-2 text-sm text-ink2">
                                <KindIcon kind={kindOf(e.file.name)} size={14} />
                                <span className="truncate font-mono text-xs">{e.file.name}</span>
                              </m.li>
                            ))}
                          </ul>
                        </m.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
              </div>
              <div className="flex flex-col gap-3 border-t border-line p-4 sm:px-5 xl:flex-row xl:items-center">
                <p role="status" className="flex min-h-12 flex-1 items-center gap-2 text-[0.9375rem] font-medium">
                  {(s.phase === "done" || s.undone) && <Check size={17} className="shrink-0 text-ok-text" aria-hidden />}
                  {status}
                </p>
                <div className="flex flex-wrap gap-2">
                  {s.phase === "done" ? (
                    <button type="button" className="btn btn-primary max-sm:w-full" onClick={() => dispatch({ type: "undo" })}>
                      <Undo2 size={17} aria-hidden />
                      {tc("undo")}
                    </button>
                  ) : s.phase === "preview" || s.phase === "organizing" ? (
                    <button type="button" className="btn btn-primary max-sm:w-full" disabled={s.phase !== "preview" || toMove(s).length === 0} onClick={() => dispatch({ type: "organize" })}>
                      <Sparkles size={17} aria-hidden />
                      {t("organize")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary max-sm:w-full"
                      disabled={s.phase !== "idle"}
                      onClick={() => {
                        track("demo_started");
                        dispatch({ type: "scan" });
                      }}
                    >
                      <Eye size={17} aria-hidden />
                      {t("preview")}
                    </button>
                  )}
                  <button type="button" className="btn btn-glass max-sm:w-full" onClick={() => dispatch({ type: "reset" })}>
                    <RotateCcw size={16} aria-hidden />
                    {tc("reset")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </MacWindow>
      </div>
    </Motion>
  );
}

function FileCard({ entry: { file, source, status }, planned, scanning, index, destination }: { entry: PlanEntry; planned: boolean; scanning: boolean; index: number; destination: string }) {
  const t = useTranslations("demo");
  const locale = useLocale();
  return (
    <m.li layout layoutId={file.id} className="relative flex min-h-[62px] items-center gap-3 overflow-hidden rounded-xl border border-line bg-surface px-3 py-2">
      {scanning && (
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="sweep absolute inset-x-0 top-0 h-1/3 bg-[linear-gradient(transparent,color-mix(in_srgb,var(--secondary)_30%,transparent))]" style={{ animationDelay: `${index * 80}ms` }} />
        </span>
      )}
      <KindIcon kind={file.isProject ? "code" : kindOf(file.name)} size={22} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[0.8125rem] text-ink">{file.name}</p>
        {planned ? (
          <p className="rise-in mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.8125rem] leading-snug text-link">
            {status === "protected" ? (
              <span className="flex items-center gap-1 text-warn-text">
                <Lock size={12} aria-hidden />
                {t("protected")}
              </span>
            ) : (
              t("goesTo", { category: destination })
            )}
            {source === "ai" && (
              <span className="flex items-center gap-1 text-ink2">
                <Sparkles size={12} aria-hidden />
                {t("byAi")}
              </span>
            )}
            {file.duplicateOf && (
              <span className="flex items-center gap-1 text-warn-text">
                <Copy size={12} aria-hidden />
                {t("duplicate")}
              </span>
            )}
          </p>
        ) : (
          <p className="mt-0.5 text-[0.8125rem] leading-snug text-ink3">{formatSize(file.size, locale)}</p>
        )}
      </div>
    </m.li>
  );
}
