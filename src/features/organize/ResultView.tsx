import { CircleCheck, History, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Card, Stat } from "@/components/ui/Card";
import { SessionStateBadge } from "@/components/widgets/StateBadges";
import { useOperations, useSession } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import { useUndo } from "@/hooks/useUndo";
import { errorText } from "@/lib/errors";
import type { Session, Task } from "@/types/ipc";

export function ResultView({ task }: { task: Task }) {
  const { t } = useTranslation();
  const { session, searching, list } = useSession(task.resultId);
  return (
    <QueryView
      query={{
        data: searching ? undefined : list.items,
        error: list.error,
        refetch: list.moreError ? list.retryMore : list.refetch,
      }}
    >
      {() => {
        if (session) return <SessionResult session={session} />;
        return (
          <Card>
            <EmptyState
              icon={CircleCheck}
              title={t(task.state === "cancelled" ? "organize.cancelled" : "organize.nothing")}
              body={t(task.state === "cancelled" ? "organize.cancelledBody" : "organize.nothingBody")}
            />
          </Card>
        );
      }}
    </QueryView>
  );
}

function SessionResult({ session: s }: { session: Session }) {
  const { t } = useTranslation();
  const f = useFormat();
  const navigate = useNavigate();
  const undo = useUndo();
  const failed = useOperations({ sessionId: s.id, state: "failed" });
  return (
    <>
      <Card
        title={s.locationName}
        description={`${f.dateTime(s.startedAt)} · ${f.duration(s.durationMs)}`}
        actions={<SessionStateBadge state={s.state} />}
      >
        <div className="grid grid-cols-4 gap-4 py-2">
          <Stat label={t("sessions.analyzed")} value={f.num(s.analyzed)} />
          <Stat label={t("sessions.moved")} value={f.num(s.moved)} />
          <Stat label={t("sessions.skipped")} value={f.num(s.skipped)} />
          <Stat label={t("sessions.errors")} value={f.num(s.errors)} />
        </div>
        <div className="mt-3 flex gap-2">
          <Button icon={Undo2} disabled={!s.undoable} busy={undo.busy} onClick={() => undo.session(s.id)}>
            {t("history.undoSession")}
          </Button>
          <Button
            icon={History}
            variant="ghost"
            onClick={() => void navigate(`/history?session=${encodeURIComponent(s.id)}`)}
          >
            {t("organize.viewHistory")}
          </Button>
        </div>
      </Card>
      {!!failed.items?.length && (
        <Card title={t("organize.failedFiles")} description={t("organize.failedHint")}>
          <ul className="divide-y divide-line">
            {failed.items.map((o) => (
              <li key={o.id} className="py-1.5">
                <span className="selectable font-medium">{o.originalName}</span>
                <p className="text-sm text-text2">{errorText(t, o.error)}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
