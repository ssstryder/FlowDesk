import { History, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, LoadingState, LoadMoreError, QueryView } from "@/components/feedback/states";
import { Toolbar } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Fields";
import { VirtualTable, type Column, type Sort } from "@/components/ui/VirtualTable";
import { SearchInput } from "@/components/widgets/FileFilters";
import { SessionStateBadge } from "@/components/widgets/StateBadges";
import { useSessions } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import { useUndo } from "@/hooks/useUndo";
import type { Session } from "@/types/ipc";

const STATES: Session["state"][] = ["completed", "partial", "cancelled", "failed", "recoveryRequired", "reverted"];
const COMPARE: Record<string, (a: Session, b: Session) => number> = {
  date: (a, b) => a.startedAt.localeCompare(b.startedAt),
  location: (a, b) => a.locationName.localeCompare(b.locationName),
  moved: (a, b) => a.moved - b.moved,
  errors: (a, b) => a.errors - b.errors,
};

export function SessionsView({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useSessions();
  const undo = useUndo();
  const [text, setText] = useState("");
  const [state, setState] = useState<Session["state"] | "">("");
  const [sort, setSort] = useState<Sort>({ id: "date", desc: true });
  const needle = text.trim().toLowerCase();
  const rows = (query.items ?? [])
    .filter((s) => (!needle || s.locationName.toLowerCase().includes(needle)) && (!state || s.state === state))
    .sort((a, b) => (COMPARE[sort.id]?.(a, b) ?? 0) * (sort.desc ? -1 : 1));
  const filtered = needle !== "" || state !== "";
  const total = filtered ? rows.length : query.total;
  // Pages arrive newest first, so any other order or a filter needs the whole history.
  const needsAll = filtered || sort.id !== "date" || !sort.desc;
  const { loadMore } = query;
  useEffect(() => {
    if (needsAll) loadMore();
  }, [needsAll, loadMore]);
  const columns: Column<Session>[] = [
    {
      id: "date",
      header: t("common.date"),
      width: "minmax(140px,166px)",
      sortable: true,
      descFirst: true,
      render: (s) => <span className="tabular-nums">{f.dateTime(s.startedAt)}</span>,
    },
    {
      id: "location",
      header: t("common.location"),
      width: "minmax(110px,1.4fr)",
      sortable: true,
      render: (s) => s.locationName,
    },
    {
      id: "kind",
      header: t("history.kind"),
      width: "minmax(90px,1fr)",
      drop: 4,
      render: (s) => <span className="text-text2">{t(`sessions.kind.${s.kind}`)}</span>,
    },
    {
      id: "state",
      header: t("common.status"),
      width: "minmax(108px,1.1fr)",
      render: (s) => <SessionStateBadge state={s.state} />,
    },
    {
      id: "moved",
      header: t("sessions.moved"),
      width: "74px",
      drop: 2,
      align: "right",
      sortable: true,
      render: (s) => f.num(s.moved),
    },
    {
      id: "skipped",
      header: t("sessions.skipped"),
      width: "74px",
      drop: 3,
      align: "right",
      render: (s) => f.num(s.skipped),
    },
    {
      id: "errors",
      header: t("sessions.errors"),
      width: "60px",
      drop: 1,
      align: "right",
      sortable: true,
      render: (s) => f.num(s.errors),
    },
    {
      id: "duration",
      header: t("history.duration"),
      width: "84px",
      drop: 5,
      align: "right",
      render: (s) => f.duration(s.durationMs),
    },
    {
      id: "undo",
      header: "",
      width: "86px",
      align: "right",
      render: (s) =>
        s.undoable > 0 && (
          <Button
            size="sm"
            icon={Undo2}
            disabled={undo.busy}
            aria-label={t("history.undoNamed", { name: s.locationName, date: f.dateTime(s.startedAt) })}
            onClick={() => undo.session(s.id)}
          >
            {t("history.undo")}
          </Button>
        ),
    },
  ];
  return (
    <QueryView query={{ data: query.items, error: query.error, refetch: query.refetch }}>
      {(items) =>
        items.length === 0 ? (
          <div className="card">
            <EmptyState icon={History} title={t("dashboard.noSession")} body={t("history.emptyBody")} />
          </div>
        ) : (
          <>
            <Toolbar>
              <SearchInput value={text} onChange={setText} label={t("history.filterLocation")} />
              <Select
                value={state}
                onChange={setState}
                label={t("common.status")}
                options={[
                  { value: "", label: t("history.anyState") },
                  ...STATES.map((s) => ({ value: s, label: t(`sessions.state.${s}`) })),
                ]}
              />
              <span className="ml-auto text-sm text-text2 tabular-nums">
                {t("history.sessionCount", { count: total, n: f.num(total) })}
              </span>
            </Toolbar>
            {rows.length ? (
              <VirtualTable
                className="flex-1"
                label={t("history.sessions")}
                columns={columns}
                rows={rows}
                rowKey={(s) => s.id}
                sort={sort}
                onSort={setSort}
                onActivate={(s) => onOpen(s.id)}
                onEndReached={loadMore}
              />
            ) : query.hasMore ? (
              !query.moreError && <LoadingState />
            ) : (
              <EmptyState icon={History} title={t("history.noMatch")} />
            )}
            <LoadMoreError list={query} />
          </>
        )
      }
    </QueryView>
  );
}
