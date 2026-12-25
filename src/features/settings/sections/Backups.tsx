import { useQueryClient } from "@tanstack/react-query";
import { DatabaseBackup, FolderSearch, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useBackups } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { BackupInfo } from "@/types/ipc";

export function Backups() {
  const { t } = useTranslation();
  const f = useFormat();
  const qc = useQueryClient();
  const query = useBackups();
  const create = useAction(() => api.createBackup(), {
    success: t("settings.data.backupCreated"),
    onSuccess: () => void query.refetch(),
  });
  const restore = useAction(api.restoreBackup, {
    success: t("settings.data.restored"),
    onSuccess: () => void qc.invalidateQueries(),
  });
  const remove = useAction(api.deleteBackup, {
    success: t("settings.data.backupDeleted"),
    onSuccess: () => void query.refetch(),
  });
  const reveal = useAction(api.revealBackup);
  const askRestore = async (b: BackupInfo) => {
    if (
      await confirm({
        title: t("settings.data.restoreTitle", { date: f.dateTime(b.createdAt) }),
        body: t("settings.data.restoreBody"),
        confirmLabel: t("settings.data.restore"),
        danger: true,
      })
    )
      restore.mutate(b.id);
  };
  const askRemove = async (b: BackupInfo) => {
    if (
      await confirm({
        title: t("settings.data.deleteBackupTitle"),
        body: t("settings.data.deleteBackupBody", { date: f.dateTime(b.createdAt) }),
        confirmLabel: t("common.delete"),
        danger: true,
      })
    )
      remove.mutate(b.id);
  };
  return (
    <Card
      title={t("settings.data.backups")}
      description={t("settings.data.backupsHint")}
      actions={
        <Button icon={DatabaseBackup} busy={create.isPending} onClick={() => create.mutate()}>
          {t("settings.data.backupNow")}
        </Button>
      }
    >
      <QueryView query={query} compact>
        {(list) =>
          list.length === 0 ? (
            <EmptyState compact icon={DatabaseBackup} title={t("settings.data.noBackups")} />
          ) : (
            <ul className="max-h-64 divide-y divide-line overflow-auto">
              {list.map((b) => (
                <li key={b.id} className="flex items-center gap-3 py-1.5">
                  <span className="min-w-0 flex-1 truncate tabular-nums">{f.dateTime(b.createdAt)}</span>
                  {!b.valid && <Badge tone="error">{t("settings.data.invalid")}</Badge>}
                  {b.otherMac && <Badge>{t("settings.data.otherMac")}</Badge>}
                  <span className="text-sm text-text2">
                    {t(b.automatic ? "settings.data.automatic" : "settings.data.manual")}
                  </span>
                  <span className="w-16 text-right text-sm text-text2 tabular-nums">{f.bytes(b.size)}</span>
                  <Button
                    size="sm"
                    disabled={!b.valid}
                    busy={restore.isPending && restore.variables === b.id}
                    onClick={() => void askRestore(b)}
                  >
                    {t("settings.data.restore")}
                  </Button>
                  <IconButton
                    icon={FolderSearch}
                    size={13}
                    label={t("common.reveal")}
                    onClick={() => reveal.mutate(b.id)}
                  />
                  <IconButton
                    icon={Trash2}
                    size={13}
                    label={t("settings.data.deleteBackup")}
                    onClick={() => void askRemove(b)}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </Card>
  );
}
