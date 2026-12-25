import { CopyCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, ErrorState, LoadMoreError, LoadingState, QueryView } from "@/components/feedback/states";
import { Card, Stat } from "@/components/ui/Card";
import { InfiniteList } from "@/components/ui/InfiniteList";
import { useDuplicateGroups, useDuplicateSummary } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import { DuplicateGroupCard } from "./DuplicateGroupCard";

export function ExactView({ action }: { action: ReactNode }) {
  const { t } = useTranslation();
  const f = useFormat();
  const summary = useDuplicateSummary();
  return (
    <QueryView query={summary}>
      {(s) =>
        s.lastRunAt === null ? (
          <Card>
            <EmptyState
              icon={CopyCheck}
              title={t("duplicates.never")}
              body={t("duplicates.neverBody")}
              action={action}
            />
          </Card>
        ) : (
          <>
            <Card>
              <div className="grid grid-cols-4 gap-4">
                <Stat label={t("dashboard.widgets.duplicates")} value={f.num(s.groups)} />
                <Stat label={t("duplicates.copies")} value={f.num(s.files)} />
                <Stat label={t("dashboard.widgets.reclaimable")} value={f.bytes(s.reclaimable)} />
                <Stat label={t("duplicates.lastRun")} value={f.relative(s.lastRunAt)} />
              </div>
            </Card>
            <Notice title={t("duplicates.noDelete")}>
              {t("duplicates.apfs")}{" "}
              {s.skippedLarge > 0 && t("duplicates.skippedLarge", { count: s.skippedLarge, n: f.num(s.skippedLarge) })}
            </Notice>
            <Groups />
          </>
        )
      }
    </QueryView>
  );
}

function Groups() {
  const { t } = useTranslation();
  const groups = useDuplicateGroups();
  if (groups.error && !groups.items) return <ErrorState error={groups.error} onRetry={() => void groups.refetch()} />;
  if (!groups.items) return <LoadingState />;
  if (groups.items.length === 0)
    return (
      <Card>
        <EmptyState icon={CopyCheck} title={t("duplicates.empty")} body={t("duplicates.emptyBody")} />
      </Card>
    );
  return (
    <InfiniteList loadMore={groups.loadMore}>
      {groups.items.map((g) => (
        <DuplicateGroupCard key={g.id} group={g} />
      ))}
      <LoadMoreError list={groups} />
    </InfiniteList>
  );
}
