import { CircleCheck, History, ListChecks, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/feedback/states";
import { toneText, type Tone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Card";
import { CategoryLabel } from "@/components/widgets/CategoryLabel";
import { SessionStateBadge } from "@/components/widgets/StateBadges";
import { useLocations } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import { useLocationName } from "@/hooks/useLocationName";
import { useMonitoring } from "@/hooks/useMonitoring";
import { useUndo } from "@/hooks/useUndo";
import { healthIssues } from "@/lib/health";
import type { WidgetProps } from "../types";

const StatusText = ({ tone, title, hint }: { tone: Tone; title: string; hint: string }) => (
  <div className="flex h-full flex-col justify-end">
    <div className={`text-lg leading-tight font-semibold ${toneText[tone]}`}>{title}</div>
    <div className="line-clamp-2 text-sm text-text2">{hint}</div>
  </div>
);

export function Health({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const issues = healthIssues(d, useLocations().data ?? []);
  const Icon = issues.length ? TriangleAlert : CircleCheck;
  return (
    <div className="flex h-full flex-col justify-end">
      <div
        className={`flex items-center gap-1.5 text-lg leading-tight font-semibold ${issues.length ? "text-warning-text" : "text-success-text"}`}
      >
        <Icon size={17} aria-hidden />
        {issues.length ? t("health.issues", { count: issues.length, n: issues.length }) : t("health.ok")}
      </div>
      <div className="line-clamp-2 text-sm text-text2">
        {issues.length ? issues.map((i) => t(`health.${i.id}`, i.params)).join(" ") : t("health.okHint")}
      </div>
    </div>
  );
}

export function LastSession({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const undo = useUndo();
  const s = d.lastSession;
  if (!s)
    return <EmptyState compact icon={History} title={t("dashboard.noSession")} body={t("dashboard.noSessionBody")} />;
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2">
        <span className="truncate text-md font-semibold">{s.locationName}</span>
        <SessionStateBadge state={s.state} />
      </div>
      <p className="text-sm text-text2">
        {t(`sessions.kind.${s.kind}`)} · {f.relative(s.startedAt)} · {f.duration(s.durationMs)}
      </p>
      <div className="mt-auto grid grid-cols-4 gap-3">
        <Stat label={t("sessions.analyzed")} value={f.num(s.analyzed)} />
        <Stat label={t("sessions.moved")} value={f.num(s.moved)} />
        <Stat label={t("sessions.skipped")} value={f.num(s.skipped)} />
        <Stat label={t("sessions.errors")} value={f.num(s.errors)} />
      </div>
      <div className="mt-auto flex justify-end">
        <Button size="sm" disabled={!s.undoable} busy={undo.busy} onClick={() => undo.session(s.id)}>
          {t("history.undoSession")}
        </Button>
      </div>
    </div>
  );
}

export function NextRun({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const name = useLocationName();
  if (!d.nextRun || d.monitoringPaused)
    return (
      <StatusText
        tone="neutral"
        title={t("dashboard.noNextRun")}
        hint={t(d.monitoringPaused ? "dashboard.nextPaused" : "dashboard.noNextRunHint")}
      />
    );
  return (
    <div className="flex h-full flex-col justify-end">
      <div className="truncate text-lg leading-tight font-semibold">{f.relative(d.nextRun.at)}</div>
      <div className="truncate text-sm text-text2">
        {name(d.nextRun.locationId)} · {f.time(d.nextRun.at)}
      </div>
    </div>
  );
}

export function Monitoring() {
  const { t } = useTranslation();
  const { state, watched } = useMonitoring();
  return (
    <StatusText
      tone={state === "active" ? "success" : state === "paused" ? "warning" : "neutral"}
      title={t(`monitoring.state.${state}`)}
      hint={state === "active" ? watched.map((l) => l.name).join(", ") : t(`monitoring.stateHint.${state}`)}
    />
  );
}

export function Gemini({ data: { ai } }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  const tone: Tone =
    ai.state === "ready"
      ? "success"
      : ai.state === "error"
        ? "error"
        : ai.state === "limited" || ai.state === "circuitOpen"
          ? "warning"
          : "neutral";
  return (
    <StatusText
      tone={tone}
      title={t(`ai.state.${ai.state}`)}
      hint={ai.hasKey ? t("ai.requestsToday", { n: f.num(ai.today) }) : t("ai.localOnly")}
    />
  );
}

export function RecentOps({ data: d }: WidgetProps) {
  const { t } = useTranslation();
  const f = useFormat();
  if (d.recentOperations.length === 0)
    return <EmptyState compact icon={ListChecks} title={t("dashboard.noOps")} body={t("dashboard.noOpsBody")} />;
  return (
    <ul className="divide-y divide-line">
      {d.recentOperations.slice(0, 7).map((o) => (
        <li key={o.id} className="grid h-7 grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto] items-center gap-3">
          <span className="truncate">{o.finalName}</span>
          <CategoryLabel id={o.categoryId} />
          <span className="text-sm text-text2 tabular-nums">{f.relative(o.createdAt)}</span>
        </li>
      ))}
    </ul>
  );
}
