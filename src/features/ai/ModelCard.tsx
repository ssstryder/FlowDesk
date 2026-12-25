import { CircleCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { Select } from "@/components/ui/Fields";
import { useAction } from "@/hooks/useAction";
import { useSettings } from "@/hooks/useSettings";
import { api } from "@/services/api";

export function ModelCard({ hasKey }: { hasKey: boolean }) {
  const { t } = useTranslation();
  const { settings, patch } = useSettings();
  const test = useAction(() => api.testAi());
  const model = settings.ai.model;
  const models = test.data ?? [];
  const options = models.map((m) => ({
    value: m.id,
    label: m.displayName === m.id ? m.id : `${m.displayName} (${m.id})`,
  }));
  if (!models.some((m) => m.id === model)) options.unshift({ value: model, label: model });
  return (
    <Card title={t("ai.model")}>
      <Row label={t("ai.test")} hint={t("ai.testHint")}>
        {test.isSuccess && (
          <span className="inline-flex items-center gap-1 text-success-text" role="status">
            <CircleCheck size={14} aria-hidden />
            {t("ai.testOk", { count: models.length, n: models.length })}
          </span>
        )}
        <Button disabled={!hasKey} busy={test.isPending} onClick={() => test.mutate()}>
          {t("ai.testAction")}
        </Button>
      </Row>
      <Row label={t("ai.modelInUse")} hint={models.length ? undefined : t("ai.modelHint")}>
        {models.length ? (
          <Select
            value={model}
            options={options}
            label={t("ai.modelInUse")}
            onChange={(v) => patch("ai", { model: v })}
            className="w-72"
          />
        ) : (
          <span className="selectable font-mono text-sm">{model}</span>
        )}
      </Row>
    </Card>
  );
}
