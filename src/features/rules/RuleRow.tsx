import type { useSortable } from "@dnd-kit/sortable";
import { Copy, GripVertical, Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Switch } from "@/components/ui/Fields";
import { Menu } from "@/components/ui/Menu";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useLocationName } from "@/hooks/useLocationName";
import { cn } from "@/lib/cn";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { Rule } from "@/types/ipc";
import { useRuleText } from "./useRuleText";

interface Props {
  rule: Rule;
  position: number;
  handle: Pick<ReturnType<typeof useSortable>, "attributes" | "listeners">;
  onEdit: () => void;
}
export function RuleRow({ rule: r, position, handle, onEdit }: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  const text = useRuleText();
  const locationName = useLocationName();
  const toggle = useAction((enabled: boolean) => api.saveRule({ ...input(r), enabled }));
  const duplicate = useAction(() => api.duplicateRule(r.id), { success: t("rules.duplicated") });
  const remove = useAction(() => api.deleteRule(r.id), { success: t("rules.deleted") });
  const ask = async () => {
    if (
      await confirm({
        title: t("rules.deleteTitle", { name: r.name }),
        body: t("rules.deleteBody"),
        confirmLabel: t("common.delete"),
        danger: true,
      })
    )
      remove.mutate();
  };
  return (
    <article aria-label={r.name} className="card flex items-start gap-2 py-3 pr-3 pl-1.5">
      <button
        type="button"
        {...handle.attributes}
        {...handle.listeners}
        aria-label={t("rules.move", { name: r.name })}
        className="mt-0.5 cursor-grab rounded-sm p-1 text-text3 hover:bg-hover hover:text-text"
      >
        <GripVertical size={14} aria-hidden />
      </button>
      <span className="mt-0.5 w-5 text-text3 tabular-nums">{position}</span>
      <div className={cn("min-w-0 flex-1", !r.enabled && "opacity-55")}>
        <button
          type="button"
          onClick={onEdit}
          className="max-w-full truncate rounded-sm text-left font-semibold hover:text-accent-text"
        >
          {r.name}
        </button>
        <p className="line-clamp-2 text-text2">{text.summary(r)}</p>
        <p className="mt-1 text-sm text-text3">
          {r.locationIds.length ? r.locationIds.map(locationName).join(", ") : t("rules.allLocations")} ·{" "}
          {t("rules.affected", { count: r.affectedCount, n: f.num(r.affectedCount) })}
          {r.lastRunAt && ` · ${f.relative(r.lastRunAt)}`}
        </p>
      </div>
      <Switch
        checked={r.enabled}
        disabled={toggle.isPending}
        onChange={(v) => toggle.mutate(v)}
        label={t("rules.enableNamed", { name: r.name })}
      />
      <Menu
        items={[
          { label: t("common.edit"), icon: Pencil, onSelect: onEdit },
          { label: t("rules.duplicate"), icon: Copy, onSelect: () => duplicate.mutate() },
          { label: t("common.delete"), icon: Trash2, danger: true, separated: true, onSelect: () => void ask() },
        ]}
      />
    </article>
  );
}

const input = ({ id, name, description, enabled, locationIds, match, conditions, actions }: Rule) => ({
  id,
  name,
  description,
  enabled,
  locationIds,
  match,
  conditions,
  actions,
});
