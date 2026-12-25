import { FolderSearch, Info, ListChecks, Undo2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, ErrorState, LoadMoreError, LoadingState } from "@/components/feedback/states";
import { Toolbar } from "@/components/layout/Page";
import { Select } from "@/components/ui/Fields";
import { Menu } from "@/components/ui/Menu";
import { VirtualTable, type Column, type Sort } from "@/components/ui/VirtualTable";
import { CategoryLabel } from "@/components/widgets/CategoryLabel";
import { CategorySelect } from "@/components/widgets/CategorySelect";
import { SearchInput } from "@/components/widgets/FileFilters";
import { OpStateBadge } from "@/components/widgets/StateBadges";
import { useOperations } from "@/hooks/queries";
import { useDebounced } from "@/hooks/useDebounced";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import { useUndo } from "@/hooks/useUndo";
import { dirname, tildify } from "@/lib/paths";
import type { OperationFilter, Operation, OpState } from "@/types/ipc";
import { OperationDialog } from "./OperationDialog";

const STATES: OpState[] = ["completed", "failed", "cancelled", "recoveryRequired", "reverted"];

export function OperationsView({ sessionId }: { sessionId?: string }) {
  const { t } = useTranslation();
  const f = useFormat();
  const undo = useUndo();
  const actions = useFileActions();
  const [text, setText] = useState("");
  const [state, setState] = useState<OpState | "">("");
  const [categoryId, setCategoryId] = useState("");
  const [sort, setSort] = useState<Sort>({ id: "date", desc: true });
  const [detail, setDetail] = useState<Operation | null>(null);
  const query = useDebounced(text.trim());
  const filter: Omit<OperationFilter, "offset" | "limit"> = {
    ...(sessionId && { sessionId }),
    ...(query && { query }),
    ...(state && { state }),
    ...(categoryId && { categoryId }),
    sort: sort.id as OperationFilter["sort"],
    desc: sort.desc,
  };
  const ops = useOperations(filter);
  const columns: Column<Operation>[] = [
    {
      id: "date",
      header: t("common.date"),
      width: "124px",
      sortable: true,
      descFirst: true,
      render: (o) => (
        <span className="text-text2 tabular-nums" title={f.dateTime(o.createdAt)}>
          {f.dateTimeShort(o.createdAt)}
        </span>
      ),
    },
    {
      id: "name",
      header: t("common.name"),
      width: "minmax(140px,1.5fr)",
      sortable: true,
      render: (o) => <span title={o.originalName}>{o.finalName}</span>,
    },
    {
      id: "from",
      header: t("history.from"),
      width: "minmax(110px,1.2fr)",
      drop: 2,
      render: (o) => (
        <span className="text-text2" title={tildify(o.sourcePath)}>
          {tildify(dirname(o.sourcePath))}
        </span>
      ),
    },
    {
      id: "to",
      header: t("history.to"),
      width: "minmax(120px,1.2fr)",
      render: (o) => (
        <span className="text-text2" title={tildify(o.destPath)}>
          {tildify(dirname(o.destPath))}
        </span>
      ),
    },
    {
      id: "category",
      header: t("common.category"),
      width: "minmax(100px,1fr)",
      drop: 3,
      render: (o) => <CategoryLabel id={o.categoryId} />,
    },
    {
      id: "state",
      header: t("common.status"),
      width: "minmax(100px,1fr)",
      drop: 1,
      render: (o) => <OpStateBadge state={o.state} />,
    },
    {
      id: "size",
      header: t("common.size"),
      width: "76px",
      drop: 4,
      align: "right",
      sortable: true,
      render: (o) => f.bytes(o.size),
    },
    {
      id: "menu",
      header: "",
      width: "28px",
      render: (o) => (
        <Menu
          items={[
            { label: t("history.details"), icon: Info, onSelect: () => setDetail(o) },
            {
              label: t("common.reveal"),
              icon: FolderSearch,
              onSelect: () => actions.reveal(o.state === "completed" ? o.destPath : o.sourcePath),
            },
            {
              label: t("history.undoFile"),
              icon: Undo2,
              disabled: o.state !== "completed" || undo.busy,
              separated: true,
              onSelect: () => undo.operation(o.id),
            },
          ]}
        />
      ),
    },
  ];
  return (
    <>
      <Toolbar>
        <SearchInput value={text} onChange={setText} label={t("files.filterName")} />
        <Select
          value={state}
          onChange={setState}
          label={t("common.status")}
          options={[
            { value: "", label: t("history.anyState") },
            ...STATES.map((s) => ({ value: s, label: t(`ops.state.${s}`) })),
          ]}
        />
        <CategorySelect
          value={categoryId}
          onChange={setCategoryId}
          label={t("common.category")}
          empty={t("files.allCategories")}
        />
        {ops.items && (
          <span className="ml-auto text-sm text-text2 tabular-nums">
            {t("common.files", { count: ops.total, n: f.num(ops.total) })}
          </span>
        )}
      </Toolbar>
      {ops.error && !ops.items ? (
        <ErrorState error={ops.error} onRetry={() => void ops.refetch()} />
      ) : !ops.items ? (
        <LoadingState />
      ) : ops.items.length === 0 ? (
        <EmptyState icon={ListChecks} title={t(query || state || categoryId ? "history.noMatch" : "dashboard.noOps")} />
      ) : (
        <>
          <VirtualTable
            className="flex-1"
            label={t("history.files")}
            columns={columns}
            rows={ops.items}
            rowKey={(o) => o.id}
            sort={sort}
            onSort={setSort}
            onActivate={setDetail}
            onEndReached={ops.loadMore}
          />
          <LoadMoreError list={ops} />
        </>
      )}
      {detail && <OperationDialog operation={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
