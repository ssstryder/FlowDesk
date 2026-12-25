import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";

type Target = Parameters<typeof api.clearData>[0];
const SIMPLE: Target[] = ["cache", "aiCache", "index", "logs"];

export function ClearData() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const clear = useAction(api.clearData, {
    success: t("settings.data.cleared"),
    onSuccess: () => void qc.invalidateQueries(),
  });
  const exportHistory = useAction(() => api.exportHistory("json"), {
    success: (ok) => (ok ? t("common.exported") : null),
  });
  const backup = useAction(() => api.createBackup(), { success: t("settings.data.backupCreated") });

  const saveFirst = (
    <div className="flex gap-2">
      <Button onClick={() => exportHistory.mutate()}>{t("settings.data.exportHistory")}</Button>
      <Button onClick={() => backup.mutate()}>{t("settings.data.backupNow")}</Button>
    </div>
  );
  const ask = async (target: Target) => {
    const heavy = target === "history" || target === "factory";
    const ok = await confirm({
      title: t(`settings.data.targets.${target}.title`),
      confirmLabel: t(`settings.data.targets.${target}.action`),
      danger: true,
      typed: target === "factory" ? t("settings.data.factoryWord") : undefined,
      body: (
        <>
          <p>{t(`settings.data.targets.${target}.warning`)}</p>
          {heavy && (
            <>
              <p className="font-medium text-text">{t("settings.data.undoLost")}</p>
              {saveFirst}
              <p>{t("settings.data.filesSafe")}</p>
            </>
          )}
        </>
      ),
    });
    if (ok) clear.mutate(target);
  };
  const row = (target: Target) => (
    <Row
      key={target}
      label={t(`settings.data.targets.${target}.name`)}
      hint={t(`settings.data.targets.${target}.hint`)}
    >
      <Button
        variant={target === "history" || target === "factory" ? "danger" : "secondary"}
        busy={clear.isPending && clear.variables === target}
        onClick={() => void ask(target)}
      >
        {t(`settings.data.targets.${target}.action`)}
      </Button>
    </Row>
  );
  return (
    <>
      <Card title={t("settings.data.clearTitle")}>{SIMPLE.map(row)}</Card>
      <Card title={t("settings.data.danger")}>{(["history", "factory"] as const).map(row)}</Card>
    </>
  );
}
