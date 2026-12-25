import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { ErrorState, LoadingState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { usePlan } from "@/hooks/queries";
import { isActive, useTasks } from "@/stores/tasks";
import type { Task } from "@/types/ipc";
import { PlanView } from "./PlanView";
import { ResultView } from "./ResultView";
import { RunningView } from "./RunningView";
import { StartView } from "./StartView";

/** The URL says which task is on screen; everything else follows from that task's live state. */
export default function OrganizePage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const locationId = params.get("location");
  const taskId = params.get("task");
  const task = useTasks((s) => (taskId ? s.tasks[taskId] : undefined));
  const loaded = useTasks((s) => s.loaded);
  const restart = () => setParams(locationId ? { location: locationId } : {});

  if (taskId && !task && !loaded) return <LoadingState />;
  if (task?.state === "completed" && task.kind === "simulate" && task.resultId)
    return <PlanScreen key={task.id} task={task} planId={task.resultId} onBack={restart} />;
  return (
    <Page
      title={t("nav.organize")}
      description={!task ? t("organize.intro") : undefined}
      width="normal"
      actions={task && !isActive(task) && <Button onClick={restart}>{t("organize.another")}</Button>}
    >
      {!task ? (
        <StartView initial={locationId} missing={taskId !== null} />
      ) : isActive(task) ? (
        <RunningView task={task} />
      ) : task.state === "failed" ? (
        <ErrorState error={task.error} onRetry={restart} />
      ) : (
        <ResultView task={task} />
      )}
    </Page>
  );
}

function PlanScreen({ task, planId, onBack }: { task: Task; planId: string; onBack: () => void }) {
  const [id] = useState(planId);
  const query = usePlan(id);
  return (
    <QueryView query={query}>
      {(plan) => <PlanView plan={plan} locationId={task.locationId ?? plan.locationId} onBack={onBack} />}
    </QueryView>
  );
}
