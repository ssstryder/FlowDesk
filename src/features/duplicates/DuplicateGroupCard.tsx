import { ExternalLink, Eye, FolderSearch, Link2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PathText } from "@/components/ui/PathText";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import type { DuplicateGroup } from "@/types/ipc";

export function DuplicateGroupCard({ group: g }: { group: DuplicateGroup }) {
  const { t } = useTranslation();
  const f = useFormat();
  const actions = useFileActions();
  return (
    <Card
      flush
      title={g.entries[0]?.name ?? g.hash.slice(0, 12)}
      description={t("duplicates.group", { n: f.num(g.entries.length), size: f.bytes(g.size) })}
      actions={
        <span className="text-sm text-text2">{t("duplicates.reclaimable", { size: f.bytes(g.reclaimable) })}</span>
      }
    >
      <ul className="divide-y divide-line border-t border-line">
        {g.entries.map((e) => (
          <li key={e.path} className="flex items-center gap-3 py-1 pr-2 pl-4">
            <button
              type="button"
              className="min-w-0 flex-1 rounded-sm text-left"
              onClick={() => actions.preview(e.path)}
              aria-label={t("preview.label", { name: e.path })}
            >
              <PathText path={e.path} className="pointer-events-none text-text" />
            </button>
            {e.hardLink && (
              <Badge tone="info" icon={Link2}>
                {t("duplicates.hardLink")}
              </Badge>
            )}
            <span className="w-28 text-right text-sm text-text2 tabular-nums">{f.date(e.modifiedAt)}</span>
            <span className="flex">
              <IconButton icon={Eye} label={t("common.quickLook")} onClick={() => actions.quickLook(e.path)} />
              <IconButton icon={ExternalLink} label={t("common.open")} onClick={() => actions.open(e.path)} />
              <IconButton icon={FolderSearch} label={t("common.reveal")} onClick={() => actions.reveal(e.path)} />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
