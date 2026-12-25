import { useQueryClient } from "@tanstack/react-query";
import { FolderPlus, LayoutGrid, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { SortableItem, SortableList } from "@/components/ui/SortableList";
import { useDashboard, useLayoutQuery } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { cn } from "@/lib/cn";
import { api } from "@/services/api";
import type { Dashboard, WidgetLayout } from "@/types/ipc";
import { DEFAULT_LAYOUT, mergeLayout } from "./layout";
import { WIDGETS } from "./registry";
import { WidgetFrame } from "./WidgetFrame";

const SPAN = { s: "col-span-1", m: "col-span-2 row-span-2", l: "col-span-2 row-span-2 min-[1100px]:col-span-4" };

export default function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const dashboard = useDashboard();
  const saved = useLayoutQuery();
  const [editing, setEditing] = useState(false);
  const save = useAction(api.saveLayout);
  const layout = mergeLayout(saved.data);
  const update = (next: WidgetLayout[] | null) => {
    const previous = qc.getQueryData(["layout"]);
    qc.setQueryData(["layout"], next);
    save.mutate(next, {
      onError: () => {
        qc.setQueryData(["layout"], previous);
        // An earlier change may have failed too, so the saved layout has the last word.
        void qc.invalidateQueries({ queryKey: ["layout"] });
      },
    });
  };
  const patch = (id: string, value: Partial<WidgetLayout>) =>
    update(layout.map((w) => (w.id === id ? { ...w, ...value } : w)));
  const hidden = layout.filter((w) => !w.visible);

  const actions = editing ? (
    <>
      <Menu
        label={t("dashboard.add")}
        trigger={(p) => (
          <Button {...p} icon={Plus} disabled={hidden.length === 0}>
            {t("dashboard.add")}
          </Button>
        )}
        items={hidden.map((w) => ({
          label: t(`dashboard.widgets.${w.id}`),
          icon: WIDGETS[w.id]?.icon,
          onSelect: () => update([...layout.filter((x) => x.id !== w.id), { ...w, visible: true }]),
        }))}
      />
      <Button icon={RotateCcw} onClick={() => update(null)} disabled={layout === DEFAULT_LAYOUT}>
        {t("common.reset")}
      </Button>
      <Button variant="primary" onClick={() => setEditing(false)}>
        {t("common.done")}
      </Button>
    </>
  ) : (
    <Button icon={LayoutGrid} onClick={() => setEditing(true)}>
      {t("dashboard.edit")}
    </Button>
  );

  return (
    <Page title={t("nav.dashboard")} description={editing ? t("dashboard.editHint") : undefined} actions={actions}>
      <QueryView query={dashboard}>
        {(d) => (
          <>
            {d.recoveryPending > 0 && (
              <Notice
                tone="warning"
                title={t("dashboard.recovery", { count: d.recoveryPending, n: d.recoveryPending })}
                action={<Button onClick={() => void navigate("/recovery")}>{t("dashboard.review")}</Button>}
              />
            )}
            {d.totalLocations === 0 && !editing ? (
              <div className="card">
                <EmptyState
                  icon={FolderPlus}
                  title={t("dashboard.empty")}
                  body={t("dashboard.emptyBody")}
                  action={
                    <Button variant="primary" onClick={() => void navigate("/locations")}>
                      {t("locations.add")}
                    </Button>
                  }
                />
              </div>
            ) : (
              <Grid data={d} layout={layout} editing={editing} onChange={update} patch={patch} />
            )}
          </>
        )}
      </QueryView>
    </Page>
  );
}

interface GridProps {
  data: Dashboard;
  layout: WidgetLayout[];
  editing: boolean;
  onChange: (l: WidgetLayout[]) => void;
  patch: (id: string, value: Partial<WidgetLayout>) => void;
}
function Grid({ data, layout, editing, onChange, patch }: GridProps) {
  const visible = layout.filter((w) => w.visible);
  const reorder = (ids: string[]) =>
    onChange([...ids.map((id) => layout.find((w) => w.id === id)!), ...layout.filter((w) => !w.visible)]);
  return (
    <SortableList ids={visible.map((w) => w.id)} onReorder={reorder} layout="grid">
      <div
        className="grid auto-rows-[calc(var(--sp)*31)] grid-cols-2 gap-3 min-[1100px]:grid-cols-4"
        style={{ gridAutoFlow: "dense" }}
      >
        {visible.map((w) => {
          const def = WIDGETS[w.id];
          if (!def) return null;
          return (
            <SortableItem key={w.id} id={w.id} disabled={!editing} className={cn("min-w-0", SPAN[w.size])}>
              {(handle) => (
                <WidgetFrame
                  id={w.id}
                  def={def}
                  size={w.size}
                  editing={editing}
                  handle={handle}
                  onResize={(size) => patch(w.id, { size })}
                  onHide={() => patch(w.id, { visible: false })}
                >
                  <def.Component data={data} size={w.size} />
                </WidgetFrame>
              )}
            </SortableItem>
          );
        })}
      </div>
    </SortableList>
  );
}
