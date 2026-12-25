import { useQuery } from "@tanstack/react-query";
import { Eye, ExternalLink, FileQuestionMark, FolderSearch, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { QueryView } from "@/components/feedback/states";
import { Button, IconButton } from "@/components/ui/Button";
import { PathText } from "@/components/ui/PathText";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import { basename } from "@/lib/paths";
import { api } from "@/services/api";
import type { Preview } from "@/types/ipc";

export function PreviewPanel({ path, onClose }: { path: string; onClose: () => void }) {
  const { t } = useTranslation();
  const actions = useFileActions();
  const query = useQuery({
    queryKey: ["preview", path],
    queryFn: () => api.preview(path),
    staleTime: 30_000,
    retry: false,
  });
  return (
    <aside
      aria-label={t("preview.label", { name: basename(path) })}
      className="glass animate-rise flex w-[300px] shrink-0 flex-col border-l border-line"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <header className="flex items-center gap-2 px-4 pt-3 pb-2">
        <h2 className="selectable min-w-0 flex-1 truncate font-semibold" title={basename(path)}>
          {basename(path)}
        </h2>
        <IconButton icon={X} label={t("common.close")} onClick={onClose} className="-mr-1.5" />
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto px-4 pb-4">
        <QueryView query={query}>{(p) => <PreviewBody preview={p} />}</QueryView>
      </div>
      <footer className="grid grid-cols-2 gap-2 border-t border-line p-3">
        <Button icon={Eye} onClick={() => actions.quickLook(path)}>
          {t("common.quickLook")}
        </Button>
        <Button icon={ExternalLink} onClick={() => actions.open(path)}>
          {t("common.open")}
        </Button>
        <Button icon={FolderSearch} onClick={() => actions.reveal(path)} className="col-span-2">
          {t("common.reveal")}
        </Button>
      </footer>
    </aside>
  );
}

function PreviewBody({ preview: p }: { preview: Preview }) {
  const { t } = useTranslation();
  const f = useFormat();
  const facts: [string, string][] = [
    [t("common.size"), f.bytes(p.size)],
    [t("preview.type"), p.mime ?? t("preview.unknownType")],
    [t("preview.created"), f.dateTime(p.createdAt)],
    [t("preview.modified"), f.dateTime(p.modifiedAt)],
    ...Object.entries(p.metadata).map(([k, v]): [string, string] => [t(`preview.meta.${k}`, { defaultValue: k }), v]),
  ];
  return (
    <>
      {p.dataUrl ? (
        <img
          src={p.dataUrl}
          alt={t("preview.thumbnail", { name: p.name })}
          className="mx-auto max-h-64 rounded-md object-contain"
        />
      ) : (
        p.text === null && (
          <div className="flex h-36 flex-col items-center justify-center gap-2 rounded-md bg-inset text-text3">
            <FileQuestionMark size={26} strokeWidth={1.4} aria-hidden />
            {t("preview.none")}
          </div>
        )
      )}
      {p.text !== null && (
        <div>
          <pre className="selectable max-h-72 overflow-auto rounded-md border border-line bg-inset p-2.5 font-mono text-xs whitespace-pre-wrap">
            {p.text}
          </pre>
          {p.truncated && <p className="mt-1 text-sm text-text3">{t("preview.truncated")}</p>}
        </div>
      )}
      <dl className="space-y-1.5">
        {facts.map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-24 shrink-0 text-text2">{k}</dt>
            <dd className="selectable min-w-0 flex-1 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <PathText path={p.path} />
    </>
  );
}
