import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/Card";
import { TaskRow } from "@/components/widgets/TaskRow";
import type { Task } from "@/types/ipc";

export function RunningView({ task }: { task: Task }) {
  const { t } = useTranslation();
  return (
    <Card
      title={t(task.kind === "simulate" ? "organize.simulating" : "organize.organizing")}
      description={t(task.kind === "simulate" ? "organize.simulatingHint" : "organize.organizingHint")}
    >
      <TaskRow task={task} />
    </Card>
  );
}
