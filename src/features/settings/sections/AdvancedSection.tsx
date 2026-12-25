import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { useAction } from "@/hooks/useAction";
import { useBoot, useSettings } from "@/hooks/useSettings";
import { LOG_LEVELS } from "@/lib/logLevels";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import { NumberRow, SelectRow, SwitchRow } from "../SettingRows";

export function AdvancedSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { devMode } = useBoot();
  const { settings, patch } = useSettings();
  const update = useQuery({ queryKey: ["update"], queryFn: api.updateStatus });
  const dev = useAction(api.setDevMode);
  const askDev = async (on: boolean) => {
    if (
      await confirm({
        title: t(on ? "settings.advanced.devOnTitle" : "settings.advanced.devOffTitle"),
        body: t(on ? "settings.advanced.devOnBody" : "settings.advanced.devOffBody"),
        confirmLabel: t("settings.advanced.restart"),
      })
    )
      dev.mutate(on);
  };
  return (
    <>
      <Card title={t("settings.advanced.logs")}>
        <SelectRow
          label={t("settings.advanced.level")}
          hint={t("settings.advanced.levelHint")}
          value={settings.data.logLevel}
          onChange={(logLevel) => patch("data", { logLevel })}
          options={LOG_LEVELS.map((v) => ({ value: v, label: t(`logLevels.${v}`) }))}
        />
        <NumberRow
          label={t("settings.advanced.logDays")}
          value={settings.data.logRetentionDays}
          min={1}
          max={365}
          unit={t("oldFiles.unit")}
          onChange={(logRetentionDays) => patch("data", { logRetentionDays })}
        />
        <Row label={t("nav.diagnostics")} hint={t("diagnostics.intro")}>
          <Button onClick={() => void navigate("/diagnostics")}>{t("common.open")}</Button>
        </Row>
      </Card>
      <Card title={t("settings.advanced.updates")}>
        <Row
          label={update.data ? t("about.version", { version: update.data.currentVersion }) : t("common.loading")}
          hint={
            update.data && t(update.data.configured ? "settings.advanced.updatesOn" : "settings.advanced.updatesOff")
          }
        />
      </Card>
      <Card title={t("settings.advanced.developer")}>
        <SwitchRow
          label={t("settings.advanced.dev")}
          hint={t("settings.advanced.devHint")}
          checked={devMode}
          disabled={dev.isPending}
          onChange={(v) => void askDev(v)}
        />
      </Card>
    </>
  );
}
