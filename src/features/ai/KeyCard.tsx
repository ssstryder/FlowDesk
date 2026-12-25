import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import { KeyInput } from "@/components/widgets/KeyInput";

export function KeyCard({ hasKey }: { hasKey: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const refresh = () => void qc.invalidateQueries({ queryKey: ["ai"] });
  const remove = useAction(() => api.deleteAiKey(), { success: t("ai.keyDeleted"), onSuccess: refresh });
  const ask = async () => {
    if (
      await confirm({
        title: t("ai.deleteKeyTitle"),
        body: t("ai.deleteKeyBody"),
        confirmLabel: t("ai.deleteKey"),
        danger: true,
      })
    )
      remove.mutate();
  };
  return (
    <Card title={t("ai.key")} description={t("ai.keyHint")}>
      {hasKey && (
        <Row label={t("ai.keySaved")}>
          <Button variant="danger" busy={remove.isPending} onClick={() => void ask()}>
            {t("ai.deleteKey")}
          </Button>
        </Row>
      )}
      <KeyInput replace={hasKey} onSaved={refresh} />
      <p className="mt-2 text-sm text-text2">{t("ai.keyWhere")}</p>
    </Card>
  );
}
