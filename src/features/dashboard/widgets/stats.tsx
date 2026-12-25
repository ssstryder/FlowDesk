import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDuplicateSummary } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import type { WidgetProps } from "../types";

const Big = ({ value, hint }: { value: ReactNode; hint: ReactNode }) => (
  <div className="flex h-full flex-col justify-end">
    <div className="truncate text-2xl leading-tight font-semibold tracking-tight tabular-nums">{value}</div>
    <div className="line-clamp-2 text-sm text-text2">{hint}</div>
  </div>
);

export function Analyzed({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  return (
    <Big
      value={f.num(d.analyzedFiles)}
      hint={
        d.analyzedFiles ? t("dashboard.analyzedHint", { size: f.bytes(d.indexedSize) }) : t("dashboard.notAnalyzed")
      }
    />
  );
}
export function Organized({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  return (
    <Big
      value={f.num(d.organizedFiles)}
      hint={d.organizedFiles ? t("dashboard.organizedHint") : t("dashboard.notOrganized")}
    />
  );
}
export function Monitored({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  return (
    <Big value={f.num(d.monitoredLocations)} hint={t("dashboard.monitoredHint", { total: f.num(d.totalLocations) })} />
  );
}
export function Reclaimable({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const ran = useDuplicateSummary().data?.lastRunAt;
  return ran === null ? (
    <Big value="–" hint={t("dashboard.noDuplicateRun")} />
  ) : (
    <Big value={f.bytes(d.reclaimable)} hint={t("dashboard.reclaimableHint")} />
  );
}
export function Duplicates({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const ran = useDuplicateSummary().data?.lastRunAt;
  return ran === null ? (
    <Big value="–" hint={t("dashboard.noDuplicateRun")} />
  ) : (
    <Big value={f.num(d.duplicateGroups)} hint={t("dashboard.duplicatesHint")} />
  );
}
export function OldFiles({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  return <Big value={f.num(d.oldFiles)} hint={t("dashboard.oldHint", { size: f.bytes(d.oldFilesSize) })} />;
}
export function LargeFiles({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  return <Big value={f.num(d.largeFiles)} hint={t("dashboard.largeHint", { size: f.bytes(d.largeFilesSize) })} />;
}
