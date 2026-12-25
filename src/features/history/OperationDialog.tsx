import { Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CategoryLabel } from "@/components/widgets/CategoryLabel";
import { OpStateBadge } from "@/components/widgets/StateBadges";
import { useRules } from "@/hooks/queries";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import { useUndo } from "@/hooks/useUndo";
import { errorText } from "@/lib/errors";
import type { Operation } from "@/types/ipc";

export function OperationDialog({ operation: o, onClose }: { operation: Operation; onClose: () => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const undo = useUndo();
  const actions = useFileActions();
  const rule = useRules().data?.find((r) => r.id === o.ruleId);
  const facts: [string, ReactNode][] = [
    [t("common.status"), <OpStateBadge key="s" state={o.state} />],
    [t("common.date"), f.dateTime(o.createdAt)],
    [t("history.originalName"), o.originalName],
    [t("history.finalName"), o.finalName],
    [t("history.from"), <code key="f">{o.sourcePath}</code>],
    [t("history.to"), <code key="t">{o.destPath}</code>],
    [t("common.size"), f.bytes(o.size)],
    [t("common.category"), <CategoryLabel key="c" id={o.categoryId} full />],
    [t("history.classifiedBy"), o.source ? t(`sources.${o.source}`) + (rule ? `: ${rule.name}` : "") : "–"],
    [t("organize.confidence"), o.confidence === null ? "–" : f.percent(o.confidence)],
    [t("history.hash"), o.hash ? <code key="h">{o.hash}</code> : "–"],
  ];
  return (
    <Dialog
      size="lg"
      title={o.finalName}
      onClose={onClose}
      footer={
        <>
          <Button onClick={() => actions.reveal(o.state === "completed" ? o.destPath : o.sourcePath)}>
            {t("common.reveal")}
          </Button>
          <Button
            icon={Undo2}
            disabled={o.state !== "completed"}
            busy={undo.busy}
            onClick={() => (undo.operation(o.id), onClose())}
          >
            {t("history.undoFile")}
          </Button>
        </>
      }
    >
      {o.error && <Notice tone="error">{errorText(t, o.error)}</Notice>}
      <dl className="mt-2 divide-y divide-line">
        {facts.map(([k, v]) => (
          <div key={k} className="flex gap-4 py-1.5">
            <dt className="w-40 shrink-0 text-text2">{k}</dt>
            <dd className="selectable min-w-0 flex-1 break-all">{v}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
