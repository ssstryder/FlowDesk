import { ArrowLeft, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { SessionStateBadge } from "@/components/widgets/StateBadges";
import { useFormat } from "@/hooks/useFormat";
import { useUndo } from "@/hooks/useUndo";
import type { Session } from "@/types/ipc";
import { OperationsView } from "./OperationsView";

export function SessionDetail({ session: s, onBack }: { session: Session; onBack: () => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const undo = useUndo();
  return (
    <>
      <section
        className="card flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 px-3 py-2.5"
        aria-label={s.locationName}
      >
        <Button variant="ghost" icon={ArrowLeft} onClick={onBack}>
          {t("common.back")}
        </Button>
        <div>
          <p className="flex items-center gap-2 font-semibold">
            {s.locationName} <SessionStateBadge state={s.state} />
          </p>
          <p className="text-sm text-text2">
            {t(`sessions.kind.${s.kind}`)} · {f.dateTime(s.startedAt)} · {f.duration(s.durationMs)}
          </p>
        </div>
        <p className="text-text2 tabular-nums">
          {t("history.counts", {
            analyzed: f.num(s.analyzed),
            moved: f.num(s.moved),
            skipped: f.num(s.skipped),
            errors: f.num(s.errors),
          })}
        </p>
        <Button
          className="ml-auto"
          icon={Undo2}
          disabled={!s.undoable}
          busy={undo.busy}
          onClick={() => undo.session(s.id)}
        >
          {t("history.undoSession")}
        </Button>
      </section>
      <OperationsView sessionId={s.id} />
    </>
  );
}
