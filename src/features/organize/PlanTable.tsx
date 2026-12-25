import { CircleHelp, CircleSlash, Copy, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toneText, type Tone } from "@/components/ui/Badge";
import { Menu } from "@/components/ui/Menu";
import { VirtualTable, type Column, type Sort } from "@/components/ui/VirtualTable";
import { CategoryLabel } from "@/components/widgets/CategoryLabel";
import { CategorySelect } from "@/components/widgets/CategorySelect";
import { useLocations } from "@/hooks/queries";
import { useFileActions } from "@/hooks/useFileActions";
import { useFormat } from "@/hooks/useFormat";
import { dirname, relativeTo, tildify } from "@/lib/paths";
import { useUi } from "@/stores/ui";
import type { PlanItem } from "@/types/ipc";
import { canOverride } from "./planFilter";

interface Props {
  rows: PlanItem[];
  sort: Sort;
  onSort: (s: Sort) => void;
  locationId: string;
  onCategory: (itemId: number, categoryId: string) => void;
  dragId: (i: PlanItem) => string | null;
}

/** Icon with a text alternative, so file names keep their space. */
const Flag = ({ icon: Icon, tone = "neutral", label }: { icon: LucideIcon; tone?: Tone; label: string }) => (
  <span role="img" aria-label={label} title={label} className={`shrink-0 ${toneText[tone]}`}>
    <Icon size={14} aria-hidden />
  </span>
);

export function PlanTable({ rows, sort, onSort, locationId, onCategory, dragId }: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  const actions = useFileActions();
  const preview = useUi((s) => s.preview);
  const root = useLocations().data?.find((l) => l.id === locationId)?.path;
  const columns: Column<PlanItem>[] = [
    {
      id: "name",
      header: t("common.name"),
      width: "minmax(140px,2fr)",
      sortable: true,
      render: (i) => (
        <span className="flex min-w-0 items-center gap-1.5" title={tildify(i.sourcePath)}>
          <span className="truncate">{i.name}</span>
          {i.renamed && <Flag icon={Copy} tone="info" label={t("organize.flags.renamed")} />}
          {i.lowConfidence && <Flag icon={TriangleAlert} tone="warning" label={t("organize.flags.lowConfidence")} />}
          {i.unknown && !i.lowConfidence && <Flag icon={CircleHelp} label={t("organize.flags.unknown")} />}
          {i.status === "protected" && <Flag icon={ShieldCheck} label={t("organize.status.protected")} />}
          {i.status === "skipped" && <Flag icon={CircleSlash} label={t("organize.status.skipped")} />}
        </span>
      ),
    },
    {
      id: "destination",
      header: t("organize.destination"),
      width: "minmax(120px,1.5fr)",
      sortable: true,
      render: (i) =>
        i.destPath ? (
          <span className="text-text2" title={tildify(i.destPath)}>
            {relativeTo(dirname(i.destPath), root) || "/"}
          </span>
        ) : (
          <span className="text-text3">{t("organize.stays")}</span>
        ),
    },
    {
      id: "category",
      header: t("common.category"),
      width: "minmax(94px,1.1fr)",
      render: (i) =>
        canOverride(i) ? (
          <CategorySelect
            className="h-6 w-full"
            value={i.categoryId ?? ""}
            empty={i.categoryId ? undefined : t("common.none")}
            label={t("organize.categoryOf", { name: i.name })}
            onChange={(id) => id && onCategory(i.id, id)}
          />
        ) : i.categoryId ? (
          <CategoryLabel id={i.categoryId} />
        ) : (
          <span className="text-text3">–</span>
        ),
    },
    {
      id: "confidence",
      header: t("organize.confidence"),
      width: "76px",
      drop: 2,
      align: "right",
      sortable: true,
      render: (i) => (i.confidence === null ? "–" : f.percent(i.confidence)),
    },
    {
      id: "reason",
      header: t("organize.reason"),
      width: "minmax(110px,1.3fr)",
      drop: 3,
      render: (i) => {
        const text = t(`reasons.${i.reason.code}`, { ...i.reason.params, defaultValue: i.reason.code });
        return (
          <span className="text-text2" title={text}>
            {text}
          </span>
        );
      },
    },
    {
      id: "size",
      header: t("common.size"),
      width: "76px",
      drop: 4,
      align: "right",
      sortable: true,
      render: (i) => f.bytes(i.size),
    },
    {
      id: "menu",
      header: "",
      width: "28px",
      render: (i) => <Menu items={actions.menu({ path: i.sourcePath, name: i.name })} />,
    },
  ];
  return (
    <VirtualTable
      className="min-w-0 flex-1"
      label={t("organize.planTable")}
      columns={columns}
      rows={rows}
      rowKey={(i) => i.id}
      sort={sort}
      onSort={onSort}
      dragId={dragId}
      selectedKey={rows.find((r) => r.sourcePath === preview)?.id}
      onActivate={(i) => actions.preview(i.sourcePath)}
      onQuickLook={(i) => actions.quickLook(i.sourcePath)}
    />
  );
}
