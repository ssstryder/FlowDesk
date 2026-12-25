"use client";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Switch } from "@/components/ui/Switch";

const NOW = 14 + 10 / 60;
const LANES = [
  { id: "downloads", manual: false, runs: [8.2, 8.9, 9.4, 10.7, 11.1, 12.6, 13.87] },
  { id: "desktop", manual: true, runs: [9.75, 11.33] },
  { id: "documents", manual: false, runs: [18] },
  { id: "pictures", manual: false, runs: Array.from({ length: 48 }, (_, i) => i / 2) },
] as const;
type LaneId = (typeof LANES)[number]["id"];

const clock = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;

/** Twenty-four hours, one lane per folder. Past runs are solid, scheduled ones are outlined. */
export function AutomationDay() {
  const t = useTranslations("automation");
  const locale = useLocale();
  const [on, setOn] = useState<Record<LaneId, boolean>>({ downloads: true, desktop: false, documents: true, pictures: true });
  const yesterday = new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-1, "day");
  return (
    <div role="group" aria-label={t("day")} className="panel overflow-hidden">
      <div className="hidden grid-cols-[300px_1fr] border-b border-line lg:grid">
        <span className="px-7 py-3 text-sm text-ink3">{t("day")}</span>
        <div aria-hidden className="relative mr-8 font-mono text-xs text-ink3">
          {[0, 6, 12, 18, 24].map((h) => (
            <span key={h} className="absolute top-3.5 -translate-x-1/2" style={{ left: `${(h / 24) * 100}%` }}>
              {String(h).padStart(2, "0")}
            </span>
          ))}
        </div>
      </div>
      <ul>
        {LANES.map((lane) => {
          const name = t(`folders.${lane.id}.name`);
          const active = on[lane.id];
          const past = lane.runs.filter((r) => r <= NOW);
          const future = active && !lane.manual ? lane.runs.filter((r) => r > NOW) : [];
          const last = past.length ? clock(past[past.length - 1]!) : `${yesterday}, 18:00`;
          const next = lane.manual || !active ? t("never") : lane.id === "downloads" ? t("whenReady") : clock(future[0]!);
          return (
            <li key={lane.id} className="grid border-b border-line last:border-0 lg:grid-cols-[300px_1fr]" data-testid={`lane-${lane.id}`}>
              <div className="flex items-start justify-between gap-4 px-5 pt-5 lg:px-7 lg:py-6">
                <div>
                  <h3 className="h3">{name}</h3>
                  <p className="text-[0.9375rem] text-ink2">{t(`folders.${lane.id}.mode`)}</p>
                  <p className="small mt-1.5 flex items-center gap-2 text-ink3">
                    <span className={clsx(active ? "live-dot" : "size-2 rounded-full bg-ink3/60")} aria-hidden />
                    {lane.manual ? t("manual") : active ? t("on") : t("off")}
                  </p>
                </div>
                {!lane.manual && <Switch checked={active} onChange={(v) => setOn((s) => ({ ...s, [lane.id]: v }))} label={t("toggle", { name })} />}
              </div>
              <div className="px-5 pt-4 pb-5 lg:mr-8 lg:px-0 lg:py-6">
                <div aria-hidden className="relative h-12 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px)] bg-[length:25%_100%]">
                  <span className="absolute top-1/2 h-px w-full bg-line2" />
                  <span className="absolute inset-y-0 w-0.5 bg-[#38bdf8]" style={{ left: `${(NOW / 24) * 100}%` }} />
                  {past.map((r) => (
                    <span key={r} className="absolute top-1/2 h-6 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" style={{ left: `${(r / 24) * 100}%` }} />
                  ))}
                  {future.map((r) => (
                    <span key={r} className="absolute top-1/2 h-6 w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-link" style={{ left: `${(r / 24) * 100}%` }} />
                  ))}
                </div>
                <dl className="small mt-2 flex flex-wrap gap-x-7 gap-y-1">
                  <div className="flex gap-1.5">
                    <dt className="text-ink3">{t("last")}</dt>
                    <dd>{last}</dd>
                  </div>
                  <div className="flex gap-1.5">
                    <dt className="text-ink3">{t("next")}</dt>
                    <dd>{next}</dd>
                  </div>
                </dl>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="small flex flex-wrap gap-x-6 gap-y-1 border-t border-line px-5 py-3.5 text-ink3 lg:px-7">
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-4 w-0.5 bg-[#38bdf8]" />
          {t("now")}
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="h-4 w-[3px] rounded-full bg-primary" />
          {t("legend")}
        </span>
      </p>
    </div>
  );
}
