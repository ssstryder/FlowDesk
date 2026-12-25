"use client";
import clsx from "clsx";
import { Check, LayoutDashboard, Radar, Rows3, Sparkles } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { TrafficLights } from "@/components/product/MacWindow";
import { Segmented } from "@/components/ui/Segmented";
import { Switch } from "@/components/ui/Switch";
import type { ThemeChoice } from "@/lib/theme";

/** `on` is the text colour that stays readable on each accent. */
const ACCENTS = {
  purple: { hex: "#8b5cf6", on: "#fff" },
  blue: { hex: "#3b82f6", on: "#fff" },
  cyan: { hex: "#22b8d9", on: "#06202a" },
  emerald: { hex: "#10b981", on: "#04211a" },
  pink: { hex: "#ec4899", on: "#fff" },
  graphite: { hex: "#64748b", on: "#fff" },
} as const;
type Accent = keyof typeof ACCENTS;
type Layout = "balanced" | "focus" | "compact";
const PALETTE = {
  dark: { "--p-bg": "11 13 20", "--p-card": "28 32 48", "--p-ink": "#f8fafc", "--p-ink2": "#a5afc2", "--p-line": "rgba(255,255,255,.12)" },
  light: { "--p-bg": "240 242 249", "--p-card": "255 255 255", "--p-ink": "#0f172a", "--p-ink2": "#475569", "--p-line": "rgba(15,23,42,.13)" },
};
const BARS = [30, 52, 41, 74, 38, 90, 62, 47, 81, 56, 70, 96];

const useSystemDark = () =>
  useSyncExternalStore(
    (notify) => {
      const media = matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => matchMedia("(prefers-color-scheme: dark)").matches,
    () => true,
  );

export function CustomizePreview() {
  const t = useTranslations("customize");
  const tc = useTranslations("common");
  const [theme, setTheme] = useState<ThemeChoice>("dark");
  const [accent, setAccent] = useState<Accent>("purple");
  const [glass, setGlass] = useState(35);
  const [blur, setBlur] = useState(24);
  const [motion, setMotion] = useState(true);
  const [layout, setLayout] = useState<Layout>("balanced");
  const systemDark = useSystemDark();
  const dark = theme === "system" ? systemDark : theme === "dark";
  const vars: Record<string, string> = {
    ...PALETTE[dark ? "dark" : "light"],
    "--p-accent": ACCENTS[accent].hex,
    "--p-on": ACCENTS[accent].on,
    "--p-alpha": `${100 - glass * 0.75}%`,
    "--p-dur": motion ? "500ms" : "0ms",
    color: "var(--p-ink)",
  };
  const card = "rounded-xl border border-[var(--p-line)] bg-[rgb(var(--p-card)/var(--p-alpha))] transition-all duration-[var(--p-dur)] ease-flow";
  const gap = layout === "compact" ? "gap-2" : "gap-3";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[1.7fr_1fr]" data-testid="customize">
      <div
        role="img"
        aria-label={t("preview")}
        data-preview-theme={dark ? "dark" : "light"}
        data-preview-layout={layout}
        style={vars}
        className="relative isolate overflow-hidden rounded-panel border border-line2 p-4 sm:p-10"
      >
        <div className="absolute inset-0 -z-10 bg-[#241a63] bg-[radial-gradient(50%_60%_at_18%_22%,#8b5cf6,transparent_70%),radial-gradient(50%_60%_at_88%_82%,#22a7e0,transparent_70%),radial-gradient(40%_40%_at_76%_16%,#d6489a,transparent_70%)]" />
        <div className="flex min-h-[400px] overflow-hidden rounded-win border border-[var(--p-line)] shadow-lift transition-[background-color] duration-[var(--p-dur)]" style={{ background: "rgb(var(--p-bg) / var(--p-alpha))", backdropFilter: `blur(${blur}px) saturate(1.4)`, WebkitBackdropFilter: `blur(${blur}px) saturate(1.4)` }}>
          <div className={clsx("hidden shrink-0 border-r border-[var(--p-line)] p-3.5 transition-[width] duration-[var(--p-dur)] sm:block", layout === "focus" ? "w-16" : "w-40")}>
            <TrafficLights size={9} />
            <div className="mt-6 space-y-1.5 text-xs">
              {[LayoutDashboard, Sparkles, Radar, Rows3].map((Icon, i) => (
                <div key={i} className="flex h-8 items-center gap-2.5 rounded-lg px-2" style={i === 0 ? { background: "color-mix(in srgb, var(--p-accent) 26%, transparent)" } : undefined}>
                  <Icon size={15} className="shrink-0" />
                  {layout !== "focus" && <span className="h-1.5 rounded-full bg-current opacity-35" style={{ width: [52, 40, 60, 34][i] }} />}
                </div>
              ))}
            </div>
          </div>
          <div className={clsx("min-w-0 flex-1", layout === "compact" ? "p-3.5" : "p-4 sm:p-5")}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]">
                <Image src="/brand/logo.webp" alt="" width={22} height={22} sizes="22px" />
                {t("p.title")}
              </span>
              <span className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ background: "var(--p-accent)", color: "var(--p-on)" }}>
                {t("p.organize")}
              </span>
            </div>
            <div className={clsx("mt-4 grid grid-cols-2", gap)}>
              {layout !== "focus" && (
                <>
                  <Tile className={card} label={t("p.organized")} value="60" />
                  <Tile className={card} label={t("p.monitoring")} value={t("p.active")} />
                </>
              )}
              <div className={clsx(card, "col-span-2 p-3.5")}>
                <p className="text-xs text-[var(--p-ink2)]">{t("p.activity")}</p>
                <div className={clsx("mt-3 flex items-end gap-[5%] transition-[height] duration-[var(--p-dur)]", layout === "focus" ? "h-44" : layout === "compact" ? "h-16" : "h-24")}>
                  {BARS.map((h, i) => (
                    <span key={i} className="flex-1 rounded-t-[4px] transition-[background-color] duration-[var(--p-dur)]" style={{ height: `${h}%`, background: "var(--p-accent)" }} />
                  ))}
                </div>
              </div>
              <div className={clsx(card, "p-3.5")}>
                <p className="text-xs text-[var(--p-ink2)]">{t("p.space")}</p>
                <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
                  {[46, 28, 16, 10].map((w, i) => (
                    <span key={w} style={{ width: `${w}%`, background: "var(--p-accent)", opacity: 1 - i * 0.24 }} />
                  ))}
                </div>
              </div>
              <div className={clsx(card, "space-y-2 p-3.5")}>
                <p className="text-xs text-[var(--p-ink2)]">{t("p.recent")}</p>
                {(layout === "compact" ? [70, 52, 62] : [70, 52]).map((w) => (
                  <span key={w} className="block h-1.5 rounded-full bg-current opacity-30" style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-center gap-7 lg:pl-4">
        <Control label={t("appearance")}>
          <Segmented<ThemeChoice> name="preview-theme" legend={t("appearance")} value={theme} onChange={setTheme} options={(["dark", "light", "system"] as const).map((v) => ({ value: v, label: tc(`themes.${v}`) }))} />
        </Control>
        <Control label={t("accent")}>
          <div role="group" aria-label={t("accent")} className="-ml-1.5 flex flex-wrap">
            {(Object.keys(ACCENTS) as Accent[]).map((a) => (
              <button key={a} type="button" aria-label={t(`accents.${a}`)} aria-pressed={a === accent} title={t(`accents.${a}`)} onClick={() => setAccent(a)} className="grid size-11 place-items-center rounded-full">
                <span className={clsx("grid size-8 place-items-center rounded-full border border-black/20 transition-shadow", a === accent && "shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--text-primary)]")} style={{ background: ACCENTS[a].hex, color: ACCENTS[a].on }}>
                  {a === accent && <Check size={15} strokeWidth={3} aria-hidden />}
                </span>
              </button>
            ))}
          </div>
        </Control>
        <Slider label={t("transparency")} value={glass} max={100} unit="%" onChange={setGlass} />
        <Slider label={t("blur")} value={blur} max={40} unit=" px" onChange={setBlur} />
        <div className="flex items-center justify-between">
          <span className="font-medium">{t("animations")}</span>
          <Switch checked={motion} onChange={setMotion} label={t("animations")} />
        </div>
        <Control label={t("layout")}>
          <Segmented<Layout> name="preview-layout" legend={t("layout")} value={layout} onChange={setLayout} options={(["balanced", "focus", "compact"] as const).map((v) => ({ value: v, label: t(`layouts.${v}`) }))} />
        </Control>
      </div>
    </div>
  );
}
const Tile = ({ label, value, className }: { label: string; value: string; className: string }) => (
  <div className={clsx(className, "min-w-0 p-3.5")}>
    <p className="truncate text-xs text-[var(--p-ink2)]">{label}</p>
    <p className="mt-1 text-xl font-semibold tracking-[-0.03em]">{value}</p>
  </div>
);
const Control = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <p aria-hidden className="mb-2 font-medium">
      {label}
    </p>
    {children}
  </div>
);
function Slider({ label, value, max, unit, onChange }: { label: string; value: number; max: number; unit: string; onChange: (n: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between font-medium">
        {label}
        <span className="font-mono text-sm font-normal text-ink3 tabular-nums">
          {value}
          {unit}
        </span>
      </span>
      <input type="range" min={0} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={`${value}${unit}`} className="range mt-1" style={{ "--fill": `${(value / max) * 100}%` } as CSSProperties} />
    </label>
  );
}
