import { Activity, ChartPie, FileType2, HardDrive, SquareSplitHorizontal } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Bars } from "@/components/charts/Bars";
import { Donut, type Slice } from "@/components/charts/Donut";
import { StackedBars } from "@/components/charts/StackedBars";
import { EmptyState } from "@/components/feedback/states";
import { Segmented } from "@/components/ui/Segmented";
import { UsageChart } from "@/components/widgets/UsageChart";
import { VolumeBar } from "@/components/widgets/VolumeBar";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { groupActivity, topWithRest, type ActivityUnit } from "@/lib/activity";
import { rootOf } from "@/lib/categories";
import { chartColor } from "@/lib/color";
import type { Dashboard } from "@/types/ipc";
import type { WidgetProps } from "../types";

/** Adds subcategories up to their top-level category. */
function useRootSlices(
  rows: Dashboard["byCategory"],
  metric: "size" | "count",
  format: (n: number) => string,
): Slice[] {
  const { t } = useTranslation();
  const c = useCategories();
  const sums = new Map<string, number>();
  for (const r of rows) sums.set(rootOf(r.categoryId), (sums.get(rootOf(r.categoryId)) ?? 0) + r[metric]);
  const { top, rest } = topWithRest([...sums], ([, v]) => v, 5);
  const slices = top.map(([id, value]) => ({ id, value, label: c.name(id), color: c.color(id), text: format(value) }));
  const other = rest.reduce((n, [, v]) => n + v, 0);
  return other
    ? [
        ...slices,
        { id: "__other", value: other, label: t("dashboard.other"), color: "var(--cat-8)", text: format(other) },
      ]
    : slices;
}

const NoFiles = ({ icon }: { icon: typeof ChartPie }) => {
  const { t } = useTranslation();
  return <EmptyState compact icon={icon} title={t("dashboard.notAnalyzed")} body={t("dashboard.notAnalyzedBody")} />;
};

export function ByCategory({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const slices = useRootSlices(d.byCategory, "size", f.bytes);
  return slices.length ? (
    <Donut slices={slices} center={f.bytes(d.indexedSize)} caption={t("dashboard.indexed")} />
  ) : (
    <NoFiles icon={ChartPie} />
  );
}
export function FileTypes({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const slices = useRootSlices(d.byCategory, "count", f.num);
  return slices.length ? (
    <Donut slices={slices} center={f.num(slices.reduce((n, s) => n + s.value, 0))} caption={t("dashboard.files")} />
  ) : (
    <NoFiles icon={ChartPie} />
  );
}
export function Extensions({ data: d }: WidgetProps) {
  const f = useFormat();
  const { t } = useTranslation();
  const { top } = topWithRest(d.byExtension, (e) => e.count, 5);
  if (!top.length) return <NoFiles icon={FileType2} />;
  return (
    <Bars
      bars={top.map((e, i) => ({
        id: e.extension,
        label: e.extension ? `.${e.extension}` : t("files.noExtension"),
        value: e.count,
        text: `${f.num(e.count)} · ${f.bytes(e.size)}`,
        color: chartColor(i),
      }))}
    />
  );
}

export function ActivityOverTime({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const [unit, setUnit] = useState<ActivityUnit>("day");
  if (!d.activity.some((a) => a.moved > 0))
    return (
      <EmptyState compact icon={Activity} title={t("dashboard.noActivity")} body={t("dashboard.noActivityBody")} />
    );
  return (
    <div className="flex h-full flex-col">
      <Segmented
        className="mb-1 self-end"
        label={t("dashboard.unit")}
        value={unit}
        onChange={setUnit}
        options={(["day", "week", "month"] as const).map((u) => ({ value: u, label: t(`dashboard.units.${u}`) }))}
      />
      <StackedBars
        className="min-h-0 flex-1"
        label={t("dashboard.widgets.activity")}
        data={groupActivity(d.activity, unit)}
        xKey="day"
        formatX={unit === "month" ? f.month : f.day}
        series={[{ key: "moved", label: t("dashboard.movedFiles"), color: "var(--c-accent)" }]}
      />
    </div>
  );
}

export function LocalVsAi({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const local = d.activity.reduce((n, a) => n + a.local, 0);
  const ai = d.activity.reduce((n, a) => n + a.ai, 0);
  if (local + ai === 0)
    return (
      <EmptyState
        compact
        icon={SquareSplitHorizontal}
        title={t("dashboard.noClassifications")}
        body={t("dashboard.noClassificationsBody")}
      />
    );
  return (
    <Donut
      center={f.num(local + ai)}
      caption={t("dashboard.last90")}
      slices={[
        {
          id: "local",
          label: t("dashboard.local"),
          value: local,
          color: "var(--cat-1)",
          text: `${f.num(local)} · ${f.percent(local / (local + ai))}`,
        },
        {
          id: "ai",
          label: "Gemini",
          value: ai,
          color: "var(--cat-2)",
          text: `${f.num(ai)} · ${f.percent(ai / (local + ai))}`,
        },
      ]}
    />
  );
}

export function StorageUse({ data: d }: WidgetProps) {
  if (!d.volumes.length) return <NoFiles icon={HardDrive} />;
  return (
    <div className="space-y-3">
      {d.volumes.slice(0, 3).map((v) => (
        <VolumeBar key={v.mountPoint} volume={v} indexed={d.volumes.length === 1 ? d.indexedSize : undefined} />
      ))}
    </div>
  );
}

export function ApiUsage() {
  const navigate = useNavigate();
  return <UsageChart days={14} className="h-full" onSetup={() => void navigate("/ai")} />;
}
