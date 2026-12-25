import { FileSearch, ShieldCheck } from "lucide-react";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, ErrorState, LoadMoreError, LoadingState } from "@/components/feedback/states";
import { Menu, type MenuItem } from "@/components/ui/Menu";
import { VirtualTable, type Column, type Sort } from "@/components/ui/VirtualTable";
import { useFiles } from "@/hooks/queries";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import { useLocationName } from "@/hooks/useLocationName";
import { dirname, tildify } from "@/lib/paths";
import { useUi } from "@/stores/ui";
import type { FileEntry, FileFilter } from "@/types/ipc";
import { CategoryLabel } from "./CategoryLabel";

type SortKey = NonNullable<FileFilter["sort"]>;
interface Props {
  label: string;
  filter: Omit<FileFilter, "offset" | "limit" | "sort" | "desc">;
  sort: { id: SortKey; desc: boolean };
  dateColumn?: "created" | "modified" | "accessed";
  empty?: ReactNode;
  extraMenu?: (file: FileEntry) => MenuItem[];
  onActivate?: (file: FileEntry) => void;
}

/** The file list used by every analysis page and by search. */
export function FileTable({
  label,
  filter,
  sort: initial,
  dateColumn = "modified",
  empty,
  extraMenu,
  onActivate,
}: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  const locationName = useLocationName();
  const actions = useFileActions();
  const preview = useUi((s) => s.preview);
  const [sort, setSort] = useState<Sort>(initial);
  const files = useFiles({ ...filter, sort: sort.id as SortKey, desc: sort.desc });
  const { loadMore } = files;
  const onEnd = useCallback(() => loadMore(), [loadMore]);

  const columns = useMemo<Column<FileEntry>[]>(
    () => [
      {
        id: "name",
        header: t("common.name"),
        width: "minmax(140px,3fr)",
        sortable: true,
        render: (x) => (
          <span className="flex min-w-0 items-center gap-2" title={tildify(x.path)}>
            <span className="truncate">{x.name}</span>
            {x.protected && <ShieldCheck size={12} className="shrink-0 text-text3" aria-label={t("files.protected")} />}
            <span className="min-w-0 shrink-[3] truncate text-sm text-text3">{tildify(dirname(x.path))}</span>
          </span>
        ),
      },
      {
        id: "location",
        header: t("common.location"),
        width: "minmax(90px,1fr)",
        drop: 3,
        render: (x) => <span className="text-text2">{locationName(x.locationId)}</span>,
      },
      {
        id: "category",
        header: t("common.category"),
        width: "minmax(100px,1.1fr)",
        drop: 2,
        render: (x) => <CategoryLabel id={x.categoryId} />,
      },
      {
        id: dateColumn,
        header: t(`files.date.${dateColumn}`),
        width: "110px",
        drop: 1,
        sortable: true,
        descFirst: true,
        render: (x) => (
          <span className="text-text2 tabular-nums">
            {f.date(dateColumn === "created" ? x.createdAt : dateColumn === "accessed" ? x.accessedAt : x.modifiedAt)}
          </span>
        ),
      },
      {
        id: "size",
        header: t("common.size"),
        width: "86px",
        align: "right",
        sortable: true,
        render: (x) => f.bytes(x.size),
      },
      {
        id: "menu",
        header: "",
        width: "28px",
        render: (x) => <Menu items={[...(extraMenu?.(x) ?? []), ...actions.menu(x)]} />,
      },
    ],
    [t, f, locationName, actions, dateColumn, extraMenu],
  );

  if (files.error && !files.items) return <ErrorState error={files.error} onRetry={() => void files.refetch()} />;
  if (!files.items) return <LoadingState />;
  if (files.items.length === 0)
    return empty ?? <EmptyState icon={FileSearch} title={t("files.empty")} body={t("files.emptyBody")} />;
  return (
    <>
      <p className="shrink-0 text-sm text-text2 tabular-nums" role="status">
        {t("common.files", { count: files.total, n: f.num(files.total) })}
      </p>
      <VirtualTable
        className="flex-1"
        label={label}
        columns={columns}
        rows={files.items}
        rowKey={(x) => x.path}
        sort={sort}
        onSort={setSort}
        selectedKey={preview}
        onActivate={onActivate ?? ((x) => actions.preview(x.path))}
        onQuickLook={(x) => actions.quickLook(x.path)}
        onEndReached={onEnd}
      />
      <LoadMoreError list={files} />
    </>
  );
}
