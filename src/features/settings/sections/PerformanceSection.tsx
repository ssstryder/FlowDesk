import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/Card";
import { useSettings } from "@/hooks/useSettings";
import { NumberRow, SelectRow } from "../SettingRows";

export function PerformanceSection() {
  const { t } = useTranslation();
  const { settings, patch } = useSettings();
  const p = settings.performance;
  return (
    <Card>
      <NumberRow
        label={t("settings.performance.tasks")}
        hint={t("settings.performance.tasksHint")}
        value={p.maxConcurrentTasks}
        min={1}
        max={8}
        onChange={(maxConcurrentTasks) => patch("performance", { maxConcurrentTasks })}
      />
      <SelectRow
        label={t("settings.performance.battery")}
        value={p.onBattery}
        onChange={(onBattery) => patch("performance", { onBattery })}
        options={(["normal", "reduce", "pause"] as const).map((v) => ({
          value: v,
          label: t(`settings.performance.batteryOptions.${v}`),
        }))}
      />
      <NumberRow
        label={t("settings.performance.hash")}
        hint={t("settings.performance.hashHint")}
        value={p.maxHashSizeMb}
        min={1}
        max={10_000_000}
        unit="MB"
        onChange={(maxHashSizeMb) => patch("performance", { maxHashSizeMb })}
      />
    </Card>
  );
}
