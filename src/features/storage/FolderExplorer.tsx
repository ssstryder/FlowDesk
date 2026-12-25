import { ChevronRight, File, Folder } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Treemap } from "@/components/charts/Treemap";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useStorageChildren } from "@/hooks/queries";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import { chartColor } from "@/lib/color";
import type { StorageNode } from "@/types/ipc";

/** Treemap and list of one folder level. Starts at the added locations. */
export function FolderExplorer() {
  const { t } = useTranslation();
  const f = useFormat();
  const actions = useFileActions();
  const [trail, setTrail] = useState<{ name: string; path: string }[]>([]);
  const current = trail.at(-1)?.path ?? null;
  const query = useStorageChildren(current);
  const enter = (n: StorageNode) =>
    n.isDir ? setTrail([...trail, { name: n.name, path: n.path }]) : actions.preview(n.path);
  return (
    <Card title={t("storage.folders")}>
      <nav aria-label={t("storage.folderPath")} className="mb-2 flex flex-wrap items-center gap-0.5 text-text2">
        <Crumb label={t("nav.locations")} last={trail.length === 0} onClick={() => setTrail([])} />
        {trail.map((c, i) => (
          <span key={c.path} className="inline-flex items-center gap-0.5">
            <ChevronRight size={12} aria-hidden />
            <Crumb label={c.name} last={i === trail.length - 1} onClick={() => setTrail(trail.slice(0, i + 1))} />
          </span>
        ))}
      </nav>
      <QueryView query={query}>
        {(nodes) => {
          const sorted = [...nodes].sort((a, b) => b.size - a.size);
          if (sorted.length === 0) return <EmptyState compact icon={Folder} title={t("storage.emptyFolder")} />;
          return (
            <div className="grid gap-4 min-[1080px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <Treemap
                className="h-72"
                label={t("storage.treemap")}
                items={sorted.slice(0, 40).map((n, i) => ({
                  id: n.path,
                  label: n.name,
                  value: n.size,
                  text: f.bytes(n.size),
                  color: n.isDir ? chartColor(i) : "var(--cat-8)",
                  onClick: () => enter(n),
                }))}
              />
              <FolderList key={current} nodes={sorted} onEnter={enter} />
            </div>
          );
        }}
      </QueryView>
    </Card>
  );
}

const PAGE = 300;

function FolderList({ nodes, onEnter }: { nodes: StorageNode[]; onEnter: (n: StorageNode) => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const [limit, setLimit] = useState(PAGE);
  return (
    <ul className="h-72 divide-y divide-line overflow-auto rounded-md border border-line">
      {nodes.slice(0, limit).map((n) => (
        <li key={n.path}>
          <button
            type="button"
            onClick={() => onEnter(n)}
            className="flex h-8 w-full items-center gap-2 px-2.5 text-left -outline-offset-2 hover:bg-hover"
          >
            {n.isDir ? (
              <Folder size={14} className="shrink-0 text-accent-text" aria-hidden />
            ) : (
              <File size={14} className="shrink-0 text-text3" aria-hidden />
            )}
            <span className="min-w-0 flex-1 truncate">{n.name}</span>
            {n.isDir && (
              <span className="text-sm text-text3 tabular-nums">
                {t("common.files", { count: n.fileCount, n: f.num(n.fileCount) })}
              </span>
            )}
            <span className="w-18 text-right tabular-nums" title={t("storage.onDisk", { size: f.bytes(n.allocated) })}>
              {f.bytes(n.size)}
            </span>
          </button>
        </li>
      ))}
      {nodes.length > limit && (
        <li className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-text2">
          {t("storage.shown", { shown: f.num(limit), total: f.num(nodes.length) })}
          <Button size="sm" onClick={() => setLimit(limit + PAGE)}>
            {t("notifications.more")}
          </Button>
        </li>
      )}
    </ul>
  );
}

const Crumb = ({ label, last, onClick }: { label: string; last: boolean; onClick: () => void }) => (
  <button
    type="button"
    disabled={last}
    aria-current={last ? "location" : undefined}
    onClick={onClick}
    className="max-w-48 truncate rounded-sm px-1 py-0.5 hover:bg-hover hover:text-text disabled:font-medium disabled:text-text"
  >
    {label}
  </button>
);
