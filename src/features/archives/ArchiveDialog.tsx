import { File, Folder, PackageOpen } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Stat } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { PathText } from "@/components/ui/PathText";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { basename } from "@/lib/paths";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import { toast } from "@/stores/toast";
import type { FileEntry } from "@/types/ipc";

export function ArchiveDialog({ file, onClose }: { file: FileEntry; onClose: () => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useQuery({ queryKey: ["archive", file.path], queryFn: () => api.archiveInfo(file.path) });
  const reveal = useAction(api.revealFile);
  const extract = useAction(() => api.extractArchive(file.path), {
    onSuccess: (path) => {
      toast("success", t("archives.extracted", { name: basename(path) }), {
        label: t("common.reveal"),
        run: () => reveal.mutate(path),
      });
      onClose();
    },
  });
  const info = query.data;
  const possible = info?.supported && !info.encrypted;
  const ask = async () => {
    if (
      info &&
      (await confirm({
        title: t("archives.extractTitle", { name: file.name }),
        body: t("archives.extractBody", { size: f.bytes(info.uncompressedSize) }),
        confirmLabel: t("archives.extract"),
      }))
    )
      extract.mutate();
  };
  return (
    <Dialog
      size="lg"
      title={file.name}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>{t("common.close")}</Button>
          <Button
            variant="primary"
            icon={PackageOpen}
            disabled={!possible}
            busy={extract.isPending}
            onClick={() => void ask()}
          >
            {t("archives.extract")}
          </Button>
        </>
      }
    >
      <PathText path={file.path} />
      <QueryView query={query}>
        {(a) => (
          <div className="mt-3 space-y-3">
            {!a.supported && <Notice tone="warning">{t("errors.archive_unsupported")}</Notice>}
            {a.encrypted && <Notice tone="warning">{t("errors.archive_encrypted")}</Notice>}
            <div className="grid grid-cols-4 gap-4">
              <Stat label={t("archives.format")} value={a.format.toUpperCase()} />
              <Stat label={t("archives.items")} value={f.num(a.entryCount)} />
              <Stat label={t("archives.compressed")} value={f.bytes(file.size)} />
              <Stat label={t("archives.uncompressed")} value={f.bytes(a.uncompressedSize)} />
            </div>
            {a.entries.length > 0 && (
              <ul className="max-h-72 divide-y divide-line overflow-auto rounded-md border border-line">
                {a.entries.map((e, i) => (
                  <li key={`${i}-${e.name}`} className="flex h-7 items-center gap-2 px-2.5">
                    {e.isDir ? (
                      <Folder size={13} className="text-text2" aria-hidden />
                    ) : (
                      <File size={13} className="text-text3" aria-hidden />
                    )}
                    <span className="selectable min-w-0 flex-1 truncate">{e.name}</span>
                    {!e.isDir && <span className="text-sm text-text2 tabular-nums">{f.bytes(e.size)}</span>}
                  </li>
                ))}
              </ul>
            )}
            {a.truncated && <p className="text-sm text-text2">{t("archives.truncated")}</p>}
          </div>
        )}
      </QueryView>
    </Dialog>
  );
}
