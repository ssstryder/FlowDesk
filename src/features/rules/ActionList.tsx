import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, IconButton } from "@/components/ui/Button";
import { Select, TextInput } from "@/components/ui/Fields";
import { Menu } from "@/components/ui/Menu";
import { CategorySelect } from "@/components/widgets/CategorySelect";
import { DestinationSelect } from "@/components/widgets/DestinationSelect";
import { ACTION_TYPES, newAction } from "@/lib/ruleModel";
import type { RuleAction } from "@/types/ipc";

export function ActionList({ actions, onChange }: { actions: RuleAction[]; onChange: (a: RuleAction[]) => void }) {
  const { t } = useTranslation();
  const replace = (i: number, a: RuleAction) => onChange(actions.map((x, j) => (j === i ? a : x)));
  const available = ACTION_TYPES.filter((type) => !actions.some((a) => a.type === type));
  return (
    <div className="space-y-2 rounded-md border border-line bg-inset p-3">
      {actions.length === 0 && <p className="text-text2">{t("rules.noActions")}</p>}
      {actions.map((a, i) => (
        <div key={a.type} className="flex flex-wrap items-center gap-2">
          <span className="w-52 shrink-0">{t(`rules.actions.${a.type}`)}</span>
          {(a.type === "moveToCategory" || a.type === "assignCategory") && (
            <CategorySelect
              value={a.categoryId}
              label={t("common.category")}
              onChange={(categoryId) => replace(i, { ...a, categoryId })}
            />
          )}
          {a.type === "moveToFolder" && (
            <>
              <DestinationSelect
                value={a.destinationId}
                onChange={(destinationId) => replace(i, { ...a, destinationId })}
              />
              <TextInput
                value={a.subfolder}
                onChange={(subfolder) => replace(i, { ...a, subfolder })}
                aria-label={t("rules.subfolder")}
                placeholder={t("rules.subfolder")}
                className="w-36"
              />
            </>
          )}
          {a.type === "groupByDate" && (
            <Select
              value={a.by}
              label={t("rules.actions.groupByDate")}
              onChange={(by) => replace(i, { ...a, by })}
              options={(["year", "month"] as const).map((v) => ({ value: v, label: t(`dateGrouping.${v}`) }))}
            />
          )}
          <IconButton
            className="ml-auto"
            icon={X}
            size={13}
            label={t("rules.removeAction")}
            onClick={() => onChange(actions.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      {available.length > 0 && (
        <Menu
          align="start"
          label={t("rules.addAction")}
          trigger={(p) => (
            <Button {...p} size="sm" icon={Plus}>
              {t("rules.addAction")}
            </Button>
          )}
          items={available.map((type) => ({
            label: t(`rules.actions.${type}`),
            onSelect: () => onChange([...actions, newAction(type)]),
          }))}
        />
      )}
    </div>
  );
}
