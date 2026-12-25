import { FileChartColumn, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import { useReports } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { cn } from "@/lib/cn";
import { api } from "@/services/api";
import { isSameDay, presetRange, toInstants, type RangePreset } from "./range";
import { ReportView } from "./ReportView";

export default function ReportsPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useReports();
  const [params, setParams] = useSearchParams();
  const [preset, setPreset] = useState<RangePreset>("week");
  const [custom, setCustom] = useState(() => presetRange("month"));
  const range = preset === "custom" ? custom : presetRange(preset);
  const valid = range.from !== "" && range.to !== "" && range.from <= range.to;
  const create = useAction(() => api.createReport(...toInstants(range)), {
    success: t("reports.created"),
    onSuccess: (r) => {
      void query.refetch();
      setParams({ id: r.id });
    },
  });
  return (
    <Page title={t("nav.reports")} description={t("reports.intro")}>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label={t("reports.period")}
            value={preset}
            onChange={setPreset}
            options={(["day", "week", "month", "custom"] as const).map((v) => ({
              value: v,
              label: t(`reports.periods.${v}`),
            }))}
          />
          {preset === "custom" && (
            <>
              <TextInput
                type="date"
                value={custom.from}
                max={custom.to}
                onChange={(from) => setCustom({ ...custom, from })}
                aria-label={t("reports.from")}
              />
              <span className="text-text2">{t("reports.until")}</span>
              <TextInput
                type="date"
                value={custom.to}
                min={custom.from}
                onChange={(to) => setCustom({ ...custom, to })}
                aria-label={t("reports.to")}
              />
            </>
          )}
          <Button
            className="ml-auto"
            variant="primary"
            icon={Plus}
            disabled={!valid}
            busy={create.isPending}
            onClick={() => create.mutate()}
          >
            {t("reports.create")}
          </Button>
        </div>
      </Card>
      <QueryView query={query}>
        {(reports) => {
          const current = reports.find((r) => r.id === params.get("id")) ?? reports[0];
          if (!current)
            return (
              <Card>
                <EmptyState icon={FileChartColumn} title={t("reports.empty")} body={t("reports.emptyBody")} />
              </Card>
            );
          return (
            <div className="grid grid-cols-[220px_minmax(0,1fr)] items-start gap-4">
              <ul className="card max-h-[70vh] overflow-auto p-1.5" aria-label={t("nav.reports")}>
                {reports.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-current={r === current || undefined}
                      onClick={() => setParams({ id: r.id })}
                      className={cn(
                        "w-full rounded-sm px-2.5 py-1.5 text-left",
                        r === current ? "bg-active" : "hover:bg-hover",
                      )}
                    >
                      <span className="block font-medium">
                        {isSameDay(r.from, r.to) ? f.date(r.from) : `${f.day(r.from)} – ${f.date(r.to)}`}
                      </span>
                      <span className="text-sm text-text2">
                        {t("reports.createdAt", { when: f.relative(r.createdAt) })}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <ReportView key={current.id} report={current} />
            </div>
          );
        }}
      </QueryView>
    </Page>
  );
}
