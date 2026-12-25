import { useTranslation } from "react-i18next";
import { api } from "@/services/api";
import { activeTasks, useTasks } from "@/stores/tasks";
import { toast } from "@/stores/toast";
import { useAction } from "./useAction";

export function useTaskControls() {
  const { t } = useTranslation();
  const pause = useAction(api.pauseTask);
  const resume = useAction(api.resumeTask);
  const cancel = useAction(api.cancelTask);
  /** Cmd+. */
  const cancelCurrent = () => {
    const task = activeTasks(useTasks.getState().tasks).find((x) => x.canCancel);
    if (task) cancel.mutate(task.id);
    else toast("info", t("tasks.nothingToCancel"));
  };
  return { pause, resume, cancel, cancelCurrent };
}
