import { CircleAlert, CircleCheck, CirclePause, LoaderCircle, Pause, Play, X } from "lucide-react";
import { createElement } from "react";
import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { useLocations } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import { useTaskControls } from "@/hooks/useTaskControls";
import { isActive } from "@/stores/tasks";
import type { Task } from "@/types/ipc";

const stateIcon = (task: Task) =>
  task.state === "paused"
    ? CirclePause
    : isActive(task)
      ? LoaderCircle
      : task.state === "completed"
        ? CircleCheck
        : CircleAlert;

/** Progress, stage, counts and controls for one background task. */
export function TaskRow({ task }: { task: Task }) {
  const { t } = useTranslation();
  const f = useFormat();
  const { pause, resume, cancel } = useTaskControls();
  const location = useLocations().data?.find((l) => l.id === task.locationId);

  const active = isActive(task);
  const title = `${t(`tasks.kind.${task.kind}`)}${location ? ` · ${location.name}` : ""}`;
  return (
    <div className="space-y-1.5 py-1">
      <div className="flex items-center gap-2">
        {createElement(stateIcon(task), {
          size: 14,
          "aria-hidden": true,
          className: task.state === "running" ? "animate-spin text-accent-text" : "text-text2",
        })}
        <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
        {active && task.canPause && task.state === "running" && (
          <IconButton icon={Pause} size={13} label={t("tasks.pause")} onClick={() => pause.mutate(task.id)} />
        )}
        {task.state === "paused" && (
          <IconButton icon={Play} size={13} label={t("tasks.resume")} onClick={() => resume.mutate(task.id)} />
        )}
        {active && task.canCancel && (
          <IconButton icon={X} size={14} label={t("tasks.cancel")} onClick={() => cancel.mutate(task.id)} />
        )}
      </div>
      {active && <Progress value={task.processed} total={task.total} label={title} paused={task.state === "paused"} />}
      <div className="flex flex-wrap gap-x-3 text-sm text-text2 tabular-nums">
        <span>
          {active && task.state !== "paused"
            ? t(`tasks.stage.${task.stage}`, { defaultValue: task.stage })
            : t(`tasks.state.${task.state}`)}
        </span>
        <span>
          {task.total !== null
            ? t("tasks.progress", { done: f.num(task.processed), total: f.num(task.total) })
            : t("tasks.processed", { done: f.num(task.processed) })}
        </span>
        <span>{t("tasks.elapsed", { time: f.duration(task.elapsedMs) })}</span>
        {task.etaMs !== null && active && <span>{t("tasks.eta", { time: f.duration(task.etaMs) })}</span>}
        {task.errorCount > 0 && (
          <span className="text-error-text">
            {t("tasks.errors", { count: task.errorCount, n: f.num(task.errorCount) })}
          </span>
        )}
      </div>
    </div>
  );
}
