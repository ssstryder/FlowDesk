import { ExternalLink, Eye, FolderSearch, ScanSearch } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, ErrorState, LoadMoreError, LoadingState, QueryView } from "@/components/feedback/states";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/Button";
import { Card, Stat } from "@/components/ui/Card";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { PathText } from "@/components/ui/PathText";
import { useSimilarGroups, useSimilarSummary } from "@/hooks/queries";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import type { SimilarGroup } from "@/types/ipc";

/** Files that look alike but differ. Never counted as duplicates or as space to recover. */
export function SimilarView({ action }: { action: ReactNode }) {
  const { t } = useTranslation();
  const f = useFormat();
  const summary = useSimilarSummary();
  return (
    <QueryView query={summary}>
      {(s) =>
        s.lastRunAt === null ? (
          <Card>
            <EmptyState icon={ScanSearch} title={t("similar.never")} body={t("similar.neverBody")} action={action} />
          </Card>
        ) : (
          <>
            <Card>
              <div className="grid grid-cols-3 gap-4">
                <Stat label={t("similar.groups")} value={f.num(s.groups)} />
                <Stat label={t("similar.files")} value={f.num(s.files)} />
                <Stat label={t("similar.lastRun")} value={f.relative(s.lastRunAt)} />
              </div>
            </Card>
            <Notice title={t("similar.notEqual")}>{t("similar.notEqualBody")}</Notice>
            <Groups />
          </>
        )
      }
    </QueryView>
  );
}

function Groups() {
  const { t } = useTranslation();
  const groups = useSimilarGroups();
  if (groups.error && !groups.items) return <ErrorState error={groups.error} onRetry={() => void groups.refetch()} />;
  if (!groups.items) return <LoadingState />;
  if (groups.items.length === 0)
    return (
      <Card>
        <EmptyState icon={ScanSearch} title={t("similar.empty")} body={t("similar.emptyBody")} />
      </Card>
    );
  return (
    <InfiniteList loadMore={groups.loadMore}>
      {groups.items.map((g) => (
        <Group key={g.id} group={g} />
      ))}
      <LoadMoreError list={groups} />
    </InfiniteList>
  );
}

function Group({ group: g }: { group: SimilarGroup }) {
  const { t } = useTranslation();
  const f = useFormat();
  const actions = useFileActions();
  return (
    <Card flush title={g.entries[0]?.name} description={t(`similar.${g.kind}`)}>
      <ul className="divide-y divide-line border-t border-line">
        {g.entries.map((e, i) => (
          <li key={e.path} className="flex items-center gap-3 py-1 pr-2 pl-4">
            <button
              type="button"
              className="min-w-0 flex-1 rounded-sm text-left"
              onClick={() => actions.preview(e.path)}
              aria-label={t("preview.label", { name: e.path })}
            >
              <PathText path={e.path} className="pointer-events-none text-text" />
            </button>
            {i === 0 ? (
              <Badge>{t("similar.reference")}</Badge>
            ) : e.score === null ? (
              <Badge>{t("similar.nameHint")}</Badge>
            ) : (
              <Badge tone="info">{t("similar.score", { value: f.percent(e.score) })}</Badge>
            )}
            <span className="w-18 text-right text-sm text-text2 tabular-nums">{f.bytes(e.size)}</span>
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
