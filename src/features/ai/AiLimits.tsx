import { useTranslation } from "react-i18next";
import { Card, Row } from "@/components/ui/Card";
import { NumberInput, Slider } from "@/components/ui/Fields";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";

const FIELDS = [
  ["perMinuteLimit", 1, 1000, ""],
  ["dailyLimit", 0, 1_000_000, ""],
  ["monthlyLimit", 0, 10_000_000, ""],
  ["maxFilesPerRequest", 1, 50, ""],
  ["maxExcerptBytes", 100, 20000, "ai.bytes"],
  ["timeoutSecs", 5, 120, "watch.seconds"],
] as const;

export function AiLimits() {
  const { t } = useTranslation();
  const f = useFormat();
  const { settings, patch } = useSettings();
  return (
    <Card title={t("ai.limits")} description={t("ai.limitsHint")}>
      {FIELDS.map(([key, min, max, unit]) => (
        <Row key={key} label={t(`ai.fields.${key}`)}>
          <NumberInput
            value={settings.ai[key]}
            min={min}
            max={max}
            label={t(`ai.fields.${key}`)}
            unit={unit ? t(unit) : undefined}
            onChange={(v) => patch("ai", { [key]: v })}
          />
        </Row>
      ))}
      <Row label={t("ai.fields.confidenceThreshold")} hint={t("ai.confidenceHint")}>
        <Slider
          value={settings.ai.confidenceThreshold}
          min={0}
          max={1}
          step={0.05}
          format={f.percent}
          label={t("ai.fields.confidenceThreshold")}
          onChange={(confidenceThreshold) => patch("ai", { confidenceThreshold }, 350)}
        />
      </Row>
    </Card>
  );
}
