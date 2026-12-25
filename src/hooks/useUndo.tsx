import { useTranslation } from "react-i18next";
import { errorText } from "@/lib/errors";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import { toast } from "@/stores/toast";
import type { UndoOutcome } from "@/types/ipc";
import { useAction } from "./useAction";

/** Undo for the last session, one session or one file. Skipped files are listed with the reason. */
export function useUndo() {
  const { t } = useTranslation();
  const report = (o: UndoOutcome) => {
    if (o.skipped.length === 0) {
      toast(
        o.reverted ? "success" : "info",
        o.reverted ? t("history.undone", { count: o.reverted, n: o.reverted }) : t("history.nothingToUndo"),
      );
      return;
    }
    void confirm({
      title: t("history.undonePartial", { reverted: o.reverted, skipped: o.skipped.length }),
      confirmLabel: t("common.done"),
      info: true,
      body: (
        <ul className="max-h-64 space-y-2 overflow-auto">
          {o.skipped.map((s) => (
            <li key={s.operationId}>
              <span className="selectable font-medium text-text">{s.name}</span>
              <br />
              {errorText(t, s.error)}
            </li>
          ))}
        </ul>
      ),
    });
  };
  const last = useAction(() => api.undoLast(), { onSuccess: report });
  const session = useAction(api.undoSession, { onSuccess: report });
  const operation = useAction(api.undoOperation, { onSuccess: report });
  const ask = async (title: string, run: () => void) => {
    if (await confirm({ title, body: t("history.undoBody"), confirmLabel: t("history.undo") })) run();
  };
  return {
    busy: last.isPending || session.isPending || operation.isPending,
    last: () => void ask(t("history.undoLastTitle"), () => last.mutate()),
    session: (id: string) => void ask(t("history.undoSessionTitle"), () => session.mutate(id)),
    operation: (id: string) => operation.mutate(id),
  };
}
