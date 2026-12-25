import { ListTodo } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/feedback/states";
import { IconButton } from "@/components/ui/Button";
import { Popover } from "@/components/ui/Popover";
import { TaskRow } from "@/components/widgets/TaskRow";
import { isActive, useTasks } from "@/stores/tasks";

export function TaskIndicator() {
  const { t } = useTranslation();
  const tasks = useTasks((s) => s.tasks);
  const all = Object.values(tasks).sort((a, b) => (b.startedAt ?? "9").localeCompare(a.startedAt ?? "9"));
  const active = all.filter(isActive);
  const recent = all.filter((x) => !isActive(x)).slice(0, 4);
  const label = active.length ? t("tasks.running", { count: active.length, n: active.length }) : t("tasks.none");
  return (
    <Popover
      label={t("tasks.title")}
      className="w-[340px] p-3"
      trigger={(p) => (
        <IconButton {...p} icon={ListTodo} label={label}>
          {active.length > 0 && (
            <span className="absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent-strong px-0.5 text-[9px] font-semibold text-accent-on">
              {active.length}
            </span>
          )}
        </IconButton>
      )}
    >
      {() => (
        <>
          <h2 className="mb-1 font-semibold">{t("tasks.title")}</h2>
          {all.length === 0 && <EmptyState compact icon={ListTodo} title={t("tasks.none")} />}
          <div className="divide-y divide-line">
            {[...active, ...recent].map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </div>
        </>
      )}
    </Popover>
  );
}
