import { FolderOpen, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Row } from "@/components/ui/Card";
import { PathText } from "@/components/ui/PathText";
import { useBackupFolder } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";

export function BackupFolderRow() {
  const { t } = useTranslation();
  const { data } = useBackupFolder();
  const changed = t("settings.data.folderChanged");
  const pick = useAction(() => api.pickBackupFolder(), { success: (r) => (r ? changed : null) });
  const reset = useAction(() => api.resetBackupFolder(), { success: changed });
  const missing = data && !data.available;
  return (
    <Row
      label={t("settings.data.folder")}
      hint={
        <>
          {t(missing ? "settings.data.folderMissingHint" : "settings.data.folderHint")}
          {data && <PathText path={data.path} className="mt-1" />}
        </>
      }
    >
      {missing && <Badge tone="warning">{t("settings.data.folderMissing")}</Badge>}
      {data?.custom && (
        <IconButton
          icon={RotateCcw}
          label={t("settings.data.folderReset")}
          disabled={reset.isPending}
          onClick={() => reset.mutate()}
        />
      )}
      <Button icon={FolderOpen} busy={pick.isPending} onClick={() => pick.mutate()}>
        {t("settings.data.folderPick")}
      </Button>
    </Row>
  );
}
