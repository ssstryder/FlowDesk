import { Download, Plus, Upload, Workflow } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { SortableItem, SortableList } from "@/components/ui/SortableList";
import { useRules } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useRouteState } from "@/hooks/useRouteState";
import { emptyRule, type RulePrefillState } from "@/lib/ruleDefaults";
import { api } from "@/services/api";
import type { Rule, RuleInput } from "@/types/ipc";
import { RuleConflicts } from "./RuleConflicts";
import { RuleEditor } from "./RuleEditor";
import { RuleRow } from "./RuleRow";

export default function RulesPage() {
  const { t } = useTranslation();
  const query = useRules();
  const [editing, setEditing] = useState<RuleInput | null>(null);
  useRouteState<RulePrefillState>(({ prefill }) => prefill && setEditing(prefill));
  const [order, setOrder] = useState<string[] | null>(null);
  const reorder = useAction(api.reorderRules, { onSuccess: () => void query.refetch().then(() => setOrder(null)) });
  const exportAll = useAction(() => api.exportRules(), { success: (ok) => (ok ? t("common.exported") : null) });
  const importAll = useAction(() => api.importRules(), {
    success: (n) => (n === null ? null : t("rules.imported", { count: n, n })),
  });

  const byPriority = [...(query.data ?? [])].sort((a, b) => a.priority - b.priority);
  // While a drag is being saved the local order wins over the stored one.
  const rules = order
    ? order.map((id) => byPriority.find((r) => r.id === id)).filter((r): r is Rule => r !== undefined)
    : byPriority;
  const create = (
    <Button variant="primary" icon={Plus} onClick={() => setEditing(emptyRule())}>
      {t("rules.add")}
    </Button>
  );
  return (
    <Page
      title={t("nav.rules")}
      width="normal"
      description={t("rules.intro")}
      actions={
        <>
          <Button icon={Download} busy={importAll.isPending} onClick={() => importAll.mutate()}>
            {t("rules.import")}
          </Button>
          <Button
            icon={Upload}
            busy={exportAll.isPending}
            disabled={rules.length === 0}
            onClick={() => exportAll.mutate()}
          >
            {t("rules.export")}
          </Button>
          {create}
        </>
      }
    >
      <QueryView query={query}>
        {() =>
          rules.length === 0 ? (
            <div className="card">
              <EmptyState icon={Workflow} title={t("rules.empty")} body={t("rules.emptyBody")} action={create} />
            </div>
          ) : (
            <>
              <RuleConflicts rules={rules} />
              <SortableList
                ids={rules.map((r) => r.id)}
                onReorder={(ids) => {
                  setOrder(ids);
                  reorder.mutate(ids, { onError: () => setOrder(null) });
                }}
              >
                <ol className="space-y-2">
                  {rules.map((rule, i) => (
                    <li key={rule.id}>
                      <SortableItem id={rule.id}>
                        {(handle) => (
                          <RuleRow rule={rule} position={i + 1} handle={handle} onEdit={() => setEditing(rule)} />
                        )}
                      </SortableItem>
                    </li>
                  ))}
                </ol>
              </SortableList>
            </>
          )
        }
      </QueryView>
      {editing && <RuleEditor key={editing.id ?? "new"} initial={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}
