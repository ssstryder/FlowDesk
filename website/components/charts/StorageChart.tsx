"use client";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, type CSSProperties } from "react";
import { KindIcon } from "@/components/product/FileIcon";
import { kindOf } from "@/content/files";
import { STORAGE, STORAGE_TOTAL, type StorageId } from "@/content/storage";
import { formatGb } from "@/lib/format";
import { treemap } from "@/lib/treemap";
import { Donut, shade } from "./Donut";

export function StorageChart() {
  const t = useTranslations("storage");
  const cat = useTranslations("cat");
  const locale = useLocale();
  const [id, setId] = useState<StorageId>("videos");
  const selected = STORAGE.find((c) => c.id === id)!;
  const tiles = useMemo(() => treemap([...STORAGE], 1.45), []);
  const gb = (n: number) => formatGb(n, locale);
  const percent = (n: number) => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(n / STORAGE_TOTAL);
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <div role="group" aria-label={t("pick")} className="relative h-[380px] sm:h-[460px]">
            {tiles.map(({ item, x, y, w, h }) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === id}
                onClick={() => setId(item.id)}
                style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, "--h": item.color } as CSSProperties}
                className="group absolute p-[2px]"
              >
                <span
                  className={clsx(
                    "flex size-full flex-col justify-between overflow-hidden rounded-xl p-2 text-left transition-[background-color,box-shadow] duration-300 sm:p-4",
                    item.id === id
                      ? "bg-[color-mix(in_srgb,var(--h)_44%,var(--surface))] shadow-[inset_0_0_0_2px_var(--h)]"
                      : "bg-[color-mix(in_srgb,var(--h)_20%,var(--surface))] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--h)_55%,transparent)] group-hover:bg-[color-mix(in_srgb,var(--h)_30%,var(--surface))]",
                  )}
                >
                  <span className="text-[0.8125rem] leading-tight font-semibold sm:text-lg sm:tracking-[-0.02em]">{cat(item.id)}</span>
                  <span className="font-mono text-xs sm:text-sm">{gb(item.value)}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="small mt-3 text-ink3">{t("total", { size: gb(STORAGE_TOTAL) })}</p>
        </div>

        <div className="panel p-5 sm:p-7" aria-live="polite" data-testid="storage-detail">
          <div className="flex flex-wrap items-center gap-6">
            <Donut parts={selected.ext.map(([key, value]) => ({ key, value }))} color={selected.color}>
              <span className="text-2xl font-semibold tracking-[-0.03em]">{percent(selected.value)}</span>
              <span className="text-xs text-ink3">{gb(selected.value)}</span>
            </Donut>
            <div className="min-w-40 flex-1">
              <h3 className="h3">{cat(selected.id)}</h3>
              <p className="sr-only">{t("byExt")}</p>
              <ul className="mt-2">
                {selected.ext.map(([ext, value], i) => (
                  <li key={ext} className="flex items-center gap-2.5 py-1 text-sm">
                    <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: shade(selected.color, i) }} />
                    <span className="font-mono">.{ext}</span>
                    <span className="ml-auto font-mono text-ink2 tabular-nums">{gb(value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-6 border-t border-line pt-5">
            <h4 className="text-sm text-ink3">{t("large")}</h4>
            <ul className="mt-1.5">
              {selected.large.map(([name, size]) => (
                <li key={name} className="flex items-center gap-2.5 py-1.5 text-sm">
                  <KindIcon kind={kindOf(name)} />
                  <span className="truncate font-mono">{name}</span>
                  <span className="ml-auto shrink-0 font-mono text-ink2 tabular-nums">{gb(size)}</span>
                </li>
              ))}
            </ul>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5">
            {(["old", "dupes"] as const).map((k) => (
              <div key={k}>
                <dt className="text-sm leading-snug text-ink3">{t(k)}</dt>
                <dd className="mt-0.5 text-xl font-semibold tracking-[-0.02em]">{gb(selected[k])}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <details className="mt-6">
        <summary className="link inline-block text-[0.9375rem] font-medium">{t("table")}</summary>
        <table className="mt-4 w-full max-w-xl text-left text-[0.9375rem]">
          <caption className="sr-only">{t("map")}</caption>
          <thead>
            <tr className="border-b border-line2">
              <th scope="col" className="py-2 font-medium">{t("thCategory")}</th>
              <th scope="col" className="py-2 text-right font-medium">{t("thSize")}</th>
              <th scope="col" className="py-2 text-right font-medium">{t("thShare")}</th>
            </tr>
          </thead>
          <tbody>
            {STORAGE.map((c) => (
              <tr key={c.id} className="border-b border-line">
                <th scope="row" className="py-2 font-normal">{cat(c.id)}</th>
                <td className="py-2 text-right font-mono text-sm tabular-nums">{gb(c.value)}</td>
                <td className="py-2 text-right font-mono text-sm tabular-nums">{percent(c.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
