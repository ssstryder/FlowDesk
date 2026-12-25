"use client";
import clsx from "clsx";
import { Check, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type CSSProperties } from "react";
import { FileSheet } from "@/components/product/FileIcon";
import { Folder } from "@/components/product/Folder";
import { MacWindow } from "@/components/product/MacWindow";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type FolderKey = "invoices" | "reports" | "presentations" | "documents" | "photos" | "screenshots" | "videos" | "archives" | "installers";
type Spot = { x: number; y: number; mx: number; my: number };

const FOLDERS: ({ key: FolderKey } & Spot)[] = [
  { key: "invoices", x: 12, y: 28, mx: 18, my: 17 },
  { key: "reports", x: 31, y: 28, mx: 50, my: 17 },
  { key: "presentations", x: 50, y: 28, mx: 82, my: 17 },
  { key: "documents", x: 69, y: 28, mx: 18, my: 49 },
  { key: "photos", x: 88, y: 28, mx: 50, my: 49 },
  { key: "screenshots", x: 21, y: 72, mx: 82, my: 49 },
  { key: "videos", x: 40, y: 72, mx: 18, my: 81 },
  { key: "archives", x: 60, y: 72, mx: 50, my: 81 },
  { key: "installers", x: 79, y: 72, mx: 82, my: 81 },
];
const FILES: ({ name: string; to: FolderKey; r: number } & Spot)[] = [
  { name: "IMG_4821.png", to: "photos", r: -9, x: 10, y: 27, mx: 17, my: 14 },
  { name: "invoice_2026.pdf", to: "invoices", r: 7, x: 27, y: 62, mx: 50, my: 11 },
  { name: "video_final.mov", to: "videos", r: -4, x: 44, y: 25, mx: 82, my: 16 },
  { name: "Screenshot 2026.png", to: "screenshots", r: 12, x: 62, y: 66, mx: 22, my: 41 },
  { name: "archive.zip", to: "archives", r: -14, x: 77, y: 24, mx: 56, my: 36 },
  { name: "report.docx", to: "reports", r: 5, x: 91, y: 58, mx: 84, my: 45 },
  { name: "installer.dmg", to: "installers", r: 16, x: 12, y: 76, mx: 16, my: 68 },
  { name: "IMG_4822.jpg", to: "photos", r: -7, x: 28, y: 22, mx: 46, my: 63 },
  { name: "presentation.pptx", to: "presentations", r: 9, x: 46, y: 77, mx: 80, my: 72 },
  { name: "document_final_v3.pdf", to: "documents", r: -11, x: 78, y: 78, mx: 45, my: 89 },
];
const style = (s: Spot, extra?: CSSProperties) => ({ "--x": s.x, "--y": s.y, "--mx": s.mx, "--my": s.my, ...extra }) as CSSProperties;

export function ChaosToClarity() {
  const t = useTranslations("chaos");
  const tc = useTranslations("common");
  const reduced = useReducedMotion();
  const [moved, setMoved] = useState(0);
  const [state, setState] = useState<"ready" | "working" | "done" | "undone">("ready");

  useEffect(() => {
    if (state !== "working") return;
    const timer = setTimeout(
      () => {
        const next = reduced ? FILES.length : moved + 1;
        setMoved(next);
        if (next >= FILES.length) setState("done");
      },
      reduced ? 0 : 190,
    );
    return () => clearTimeout(timer);
  }, [state, moved, reduced]);

  const start = () => {
    setMoved(0);
    setState("working");
  };
  const undo = () => {
    setMoved(0);
    setState("undone");
  };
  const count = (k: FolderKey) => FILES.slice(0, moved).filter((f) => f.to === k).length;
  return (
    <div data-testid="chaos" data-state={state}>
      <MacWindow title="Downloads">
        <div className="stage relative h-[520px] overflow-hidden md:h-[440px]" role="img" aria-label={state === "done" ? t("done") : t("stage")}>
          {FOLDERS.map((f) => {
            const n = count(f.key);
            return (
              <div key={f.key} className="spot flex w-28 flex-col items-center gap-2 text-center" style={style(f, { opacity: n ? 1 : 0, scale: n ? 1 : 0.7, transition: "opacity .4s .3s, scale .5s .3s var(--ease-out)" })}>
                <Folder size={68} open={state === "working" && n > 0} />
                <span className="text-sm leading-tight font-medium">
                  {t(`folders.${f.key}`)}
                  <span className="block font-mono text-xs font-normal text-ink3">{n || 1}</span>
                </span>
              </div>
            );
          })}
          {FILES.map((f, i) => {
            const gone = i < moved;
            const target = gone ? FOLDERS.find((x) => x.key === f.to)! : f;
            return (
              <div
                key={f.name}
                className="spot flex w-28 flex-col items-center gap-2"
                style={style(target, { rotate: gone ? "0deg" : `${f.r}deg`, scale: gone ? 0.3 : 1, opacity: gone ? 0 : 1, transitionDelay: gone || state !== "undone" ? undefined : `${i * 35}ms`, zIndex: 1 })}
              >
                <FileSheet name={f.name} size={52} />
                <span className="max-w-full truncate rounded-md px-1.5 font-mono text-xs text-ink2">{f.name}</span>
              </div>
            );
          })}
        </div>
        <div className="flex flex-col gap-4 border-t border-line p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p role="status" className="flex items-center gap-2 font-medium">
              {state === "done" && <Check size={18} className="shrink-0 text-ok-text" aria-hidden />}
              {t(state)}
            </p>
            <div className="mt-2.5 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-glass2" role="progressbar" aria-label={t("working")} aria-valuenow={moved} aria-valuemin={0} aria-valuemax={FILES.length}>
                <div className="h-full origin-left rounded-full bg-[image:var(--gradient)] transition-transform duration-300" style={{ transform: `scaleX(${moved / FILES.length})` }} />
              </div>
              <span className="font-mono text-xs text-ink3 tabular-nums">{t("progress", { done: moved, total: FILES.length })}</span>
            </div>
          </div>
          <div className="flex gap-2">
            {state === "done" ? (
              <>
                <button type="button" className="btn btn-glass flex-1" onClick={undo}>
                  <Undo2 size={17} aria-hidden />
                  {tc("undo")}
                </button>
                <button type="button" className="btn btn-primary flex-1" onClick={start}>
                  <RotateCcw size={16} aria-hidden />
                  {tc("replay")}
                </button>
              </>
            ) : (
              <button type="button" className={clsx("btn btn-primary w-full sm:min-w-36")} onClick={start} disabled={state === "working"}>
                <Sparkles size={17} aria-hidden />
                {t("organize")}
              </button>
            )}
          </div>
        </div>
      </MacWindow>
    </div>
  );
}
