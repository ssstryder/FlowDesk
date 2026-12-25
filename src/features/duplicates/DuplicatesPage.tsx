import { CopyCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, ErrorState, LoadingState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Card, Stat } from "@/components/ui/Card";
import { useDuplicateGroups, useDuplicateSummary } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { api } from "@/services/api";
import { isActive, useTasks } from "@/stores/tasks";
import { DuplicateGroupCard } from "./DuplicateGroupCard";

export default function DuplicatesPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const summary = useDuplicateSummary();
  const running = useTasks((s) => Object.values(s.tasks).some((x) => x.kind === "duplicates" && isActive(x)));
  const find = useAction(() => api.findDuplicates());
  const button = (
    <Button variant="primary" icon={CopyCheck} busy={find.isPending || running} onClick={() => find.mutate()}>
      {t(running ? "duplicates.running" : "duplicates.run")}
    </Button>
  );
  return (
    <Page title={t("nav.duplicates")} description={t("duplicates.intro")} actions={button}>
      <QueryView query={summary}>
        {(s) =>
          s.lastRunAt === null ? (
            <Card>
              <EmptyState
                icon={CopyCheck}
                title={t("duplicates.never")}
                body={t("duplicates.neverBody")}
                action={button}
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
                {s.skippedLarge > 0 &&
                  t("duplicates.skippedLarge", { count: s.skippedLarge, n: f.num(s.skippedLarge) })}
              </Notice>
              <Groups />
            </>
          )
        }
      </QueryView>
    </Page>
  );
}

function Groups() {
  const { t } = useTranslation();
  const groups = useDuplicateGroups();
  const end = useRef<HTMLDivElement>(null);
  const { loadMore } = groups;
  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(([e]) => e?.isIntersecting && loadMore(), { rootMargin: "400px" });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [loadMore]);
  if (groups.error && !groups.items) return <ErrorState error={groups.error} onRetry={() => void groups.refetch()} />;
  if (!groups.items) return <LoadingState />;
  if (groups.items.length === 0)
    return (
      <Card>
        <EmptyState icon={CopyCheck} title={t("duplicates.empty")} body={t("duplicates.emptyBody")} />
      </Card>
    );
  return (
    <div className="space-y-3">
      {groups.items.map((g) => (
        <DuplicateGroupCard key={g.id} group={g} />
      ))}
      <div ref={end} />
    </div>
  );
}
