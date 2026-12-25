import { DndContext, DragOverlay, PointerSensor, pointerWithin, useSensor, useSensors } from "@dnd-kit/core";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, FileSearch, PanelRight, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState } from "@/components/feedback/states";
import { Page, Toolbar } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import type { Sort } from "@/components/ui/VirtualTable";
import { SearchInput } from "@/components/widgets/FileFilters";
import { useAction } from "@/hooks/useAction";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { useLocationName } from "@/hooks/useLocationName";
import { cn } from "@/lib/cn";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import { useUi } from "@/stores/ui";
import type { Plan } from "@/types/ipc";
import { CategoryDropPanel } from "./CategoryDropPanel";
import { canOverride, filterPlan, sortPlan, type PlanFilter } from "./planFilter";
import { PlanSummary } from "./PlanSummary";
import { PlanTable } from "./PlanTable";

export function PlanView({ plan, locationId, onBack }: { plan: Plan; locationId: string; onBack: () => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const name = useLocationName()(locationId);
  const categories = useCategories();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const { summary } = plan;
  const [filter, setFilter] = useState<PlanFilter>({
    status: summary.toMove > 0 ? "move" : "all",
    query: "",
    flag: "",
  });
  const [sort, setSort] = useState<Sort>({ id: "destination", desc: false });
  const [panel, setPanel] = useState(true);
  // Beside the preview a narrow window has no room for the panel; the table's category column still changes them.
  const hidePanel = useUi((s) => s.preview) ? "max-[1100px]:hidden" : undefined;
  const [dragging, setDragging] = useState<string | null>(null);
  const rows = useMemo(() => sortPlan(filterPlan(plan.items, filter), sort.id, sort.desc), [plan.items, filter, sort]);

  const override = useAction(
    ({ itemId, categoryId }: { itemId: number; categoryId: string }) =>
      api.overridePlanItem(plan.id, itemId, categoryId),
    {
      success: (_, { categoryId }) => t("organize.overridden", { category: categories.name(categoryId) }),
      onSuccess: (next) => qc.setQueryData(["plan", plan.id], next),
    },
  );
  const execute = useAction(() => api.executePlan(plan.id), {
    onSuccess: (taskId) =>
      void navigate(`/organize?location=${encodeURIComponent(locationId)}&task=${encodeURIComponent(taskId)}`),
  });
  const ask = async () => {
    const ok = await confirm({
      title: t("organize.executeTitle", { count: summary.toMove, n: f.num(summary.toMove) }),
      body: t("organize.executeBody"),
      confirmLabel: t("organize.execute"),
    });
    if (ok) execute.mutate();
  };
  const setCategory = (itemId: number, categoryId: string) => override.mutate({ itemId, categoryId });

  const statuses = [
    ["move", summary.toMove],
    ["protected", summary.protected],
    ["skipped", summary.skipped],
    ["organized", summary.organized],
    ["all", summary.total],
  ] as const;

  return (
    <Page
      fill
      title={t("organize.planTitle", { name })}
      description={t("organize.planHint")}
      actions={
        <>
          <Button icon={ArrowLeft} variant="ghost" onClick={onBack}>
            {t("common.back")}
          </Button>
          <Button
            variant="primary"
            icon={Sparkles}
            disabled={summary.toMove === 0}
            busy={execute.isPending}
            onClick={() => void ask()}
          >
            {t("organize.execute")}
          </Button>
        </>
      }
    >
      <PlanSummary plan={plan} />
      <Toolbar>
        <Segmented
          label={t("common.status")}
          value={filter.status}
          onChange={(status) => setFilter({ ...filter, status })}
          options={statuses.map(([value, n]) => ({ value, label: `${t(`organize.status.${value}`)} ${f.num(n)}` }))}
        />
        <Select
          label={t("organize.flag")}
          value={filter.flag}
          onChange={(flag) => setFilter({ ...filter, flag })}
          options={[
            { value: "", label: t("organize.flags.any") },
            { value: "lowConfidence", label: `${t("organize.flags.lowConfidence")} (${f.num(summary.lowConfidence)})` },
            { value: "renamed", label: `${t("organize.flags.renamed")} (${f.num(summary.conflicts)})` },
            { value: "unknown", label: `${t("organize.flags.unknown")} (${f.num(summary.unknown)})` },
          ]}
        />
        <SearchInput
          value={filter.query}
          onChange={(query) => setFilter({ ...filter, query })}
          label={t("organize.searchPlan")}
        />
        <Button
          className={cn("ml-auto", hidePanel)}
          variant="ghost"
          icon={PanelRight}
          aria-pressed={panel}
          onClick={() => setPanel(!panel)}
        >
          {t("nav.categories")}
        </Button>
      </Toolbar>
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={({ active }) => setDragging(plan.items.find((i) => `item-${i.id}` === active.id)?.name ?? null)}
        onDragCancel={() => setDragging(null)}
        onDragEnd={({ active, over }) => {
          setDragging(null);
          if (over) setCategory(Number(String(active.id).slice(5)), String(over.id));
        }}
      >
        <div className="flex min-h-44 flex-1 gap-3">
          {rows.length === 0 ? (
            <div className="card flex-1">
              <EmptyState
                icon={FileSearch}
                title={t(summary.total ? "organize.noMatch" : "organize.nothing")}
                body={summary.total ? undefined : t("organize.nothingBody")}
              />
            </div>
          ) : (
            <PlanTable
              rows={rows}
              sort={sort}
              onSort={setSort}
              locationId={locationId}
              onCategory={setCategory}
              dragId={(i) => (canOverride(i) ? `item-${i.id}` : null)}
            />
          )}
          {panel && <CategoryDropPanel className={hidePanel} />}
        </div>
        <DragOverlay dropAnimation={null}>
          {dragging && (
            <div className="glass-pop w-fit max-w-72 truncate rounded-md border border-accent px-3 py-1.5 shadow-pop">
              {dragging}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </Page>
  );
}
