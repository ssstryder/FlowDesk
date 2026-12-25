import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Card } from "@/components/ui/Card";
import { useSettings } from "@/hooks/useSettings";
import { NumberRow, SelectRow, SwitchRow } from "../SettingRows";
import { Backups } from "./Backups";
import { BackupFolderRow } from "./BackupFolderRow";
import { ClearData } from "./ClearData";
import { ImportExport } from "./ImportExport";

export function DataSection() {
  const { t } = useTranslation();
  const { settings, patch } = useSettings();
  const d = settings.data;
  return (
    <>
      <Notice>{t("settings.data.filesSafe")}</Notice>
      <Card title={t("settings.data.auto")}>
        <SelectRow
          label={t("settings.data.frequency")}
          value={d.backupFrequency}
          onChange={(backupFrequency) => patch("data", { backupFrequency })}
          options={(["off", "daily", "weekly"] as const).map((v) => ({
            value: v,
            label: t(`settings.data.frequencies.${v}`),
          }))}
        />
        <NumberRow
          label={t("settings.data.retention")}
          value={d.backupRetention}
          min={1}
          max={60}
          onChange={(backupRetention) => patch("data", { backupRetention })}
        />
        <BackupFolderRow />
      </Card>
      <Backups />
      <ImportExport />
      <Card title={t("nav.reports")}>
        <SwitchRow
          label={t("settings.data.reportPaths")}
          hint={t("settings.data.reportPathsHint")}
          checked={d.reportIncludePaths}
          onChange={(reportIncludePaths) => patch("data", { reportIncludePaths })}
        />
      </Card>
      <ClearData />
    </>
  );
}
