import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bars } from "@/components/charts/Bars";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, Stat } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Fields";
import { SessionStateBadge } from "@/components/widgets/StateBadges";
import { useAction } from "@/hooks/useAction";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";
import { topWithRest } from "@/lib/activity";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { Report } from "@/types/ipc";
import { isSameDay } from "./range";

export function ReportView({ report: r }: { report: Report }) {
  const { t } = useTranslation();
  const f = useFormat();
  const categories = useCategories();
  const { settings } = useSettings();
  const [paths, setPaths] = useState(settings.data.reportIncludePaths);
  const exportReport = useAction((format: "csv" | "json" | "pdf") => api.exportReport(r.id, format, paths), {
    success: (ok) => (ok ? t("common.exported") : null),
  });
  const remove = useAction(() => api.deleteReport(r.id), { success: t("reports.deleted") });
  const ask = async () => {
    if (
      await confirm({
        title: t("reports.deleteTitle"),
        body: t("reports.deleteBody"),
        confirmLabel: t("common.delete"),
        danger: true,
      })
    )
      remove.mutate();
  };
  const stats: [string, string][] = [
    [t("sessions.analyzed"), f.num(r.analyzed)],
    [t("sessions.moved"), f.num(r.moved)],
    [t("sessions.skipped"), f.num(r.skipped)],
    [t("sessions.errors"), f.num(r.errors)],
    [t("reports.conflicts"), f.num(r.conflicts)],
    [t("dashboard.widgets.duplicates"), f.num(r.duplicateGroups)],
    [t("reports.aiRequests"), f.num(r.aiRequests)],
    [t("history.duration"), f.duration(r.durationMs)],
  ];
  const { top } = topWithRest(r.categories, (c) => c.count, 10);
  return (
    <div className="space-y-4">
      <Card
        title={isSameDay(r.from, r.to) ? f.date(r.from) : `${f.date(r.from)} – ${f.date(r.to)}`}
        description={r.locations.join(", ") || t("reports.noLocations")}
        actions={
          <span className="flex gap-1.5">
            {(["pdf", "csv", "json"] as const).map((format) => (
              <Button
                key={format}
                busy={exportReport.isPending && exportReport.variables === format}
                onClick={() => exportReport.mutate(format)}
                aria-label={t("reports.exportAs", { format: format.toUpperCase() })}
              >
                {format.toUpperCase()}
              </Button>
            ))}
            <IconButton icon={Trash2} label={t("reports.delete")} onClick={() => void ask()} />
          </span>
        }
      >
        <div className="grid grid-cols-4 gap-4 py-1">
          {stats.map(([label, value]) => (
            <Stat key={label} label={label} value={value} />
          ))}
        </div>
        <div className="mt-3 border-t border-line pt-3">
          <Checkbox checked={paths} onChange={setPaths}>
            {t("reports.includePaths")}
          </Checkbox>
        </div>
      </Card>
      {top.length > 0 && (
        <Card title={t("reports.byCategory")}>
          <Bars
            bars={top.map((c) => ({
              id: c.categoryId,
              label: categories.fullName(c.categoryId),
              value: c.count,
              text: f.num(c.count),
              color: categories.color(c.categoryId),
            }))}
          />
        </Card>
      )}
      {r.sessions.length > 0 && (
        <Card title={t("history.sessions")}>
          <ul className="divide-y divide-line">
            {r.sessions.map((s) => (
              <li key={s.id} className="flex items-center gap-4 py-1.5">
                <span className="w-36 shrink-0 text-text2 tabular-nums">{f.dateTime(s.startedAt)}</span>
                <span className="min-w-0 flex-1 truncate">{s.locationName}</span>
                <span className="text-text2 tabular-nums">
                  {t("reports.movedCount", { count: s.moved, n: f.num(s.moved) })}
                </span>
                <SessionStateBadge state={s.state} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
