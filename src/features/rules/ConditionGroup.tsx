import { ListPlus, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, IconButton } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { newCondition, newGroup } from "@/lib/ruleModel";
import type { RuleCondition } from "@/types/ipc";
import { ConditionRow } from "./ConditionRow";

const MAX_DEPTH = 3;
interface Props {
  match: "all" | "any";
  conditions: RuleCondition[];
  onChange: (match: "all" | "any", conditions: RuleCondition[]) => void;
  depth?: number;
}

/** AND/OR group; groups can be nested up to three levels. */
export function ConditionGroup({ match, conditions, onChange, depth = 0 }: Props) {
  const { t } = useTranslation();
  const replace = (i: number, c: RuleCondition) =>
    onChange(
      match,
      conditions.map((x, j) => (j === i ? c : x)),
    );
  const remove = (i: number) =>
    onChange(
      match,
      conditions.filter((_, j) => j !== i),
    );
  return (
    <div role="group" aria-label={t("rules.group")} className="space-y-2 rounded-md border border-line bg-inset p-3">
      <Segmented
        label={t("rules.match")}
        value={match}
        onChange={(m) => onChange(m, conditions)}
        options={[
          { value: "all", label: t("rules.matchAll") },
          { value: "any", label: t("rules.matchAny") },
        ]}
      />
      {conditions.map((c, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="w-7 shrink-0 pt-1.5 text-right text-sm text-text3">{i > 0 && t(`rules.join.${match}`)}</span>
          <div className="min-w-0 flex-1">
            {c.type === "group" ? (
              <ConditionGroup
                depth={depth + 1}
                match={c.match}
                conditions={c.conditions}
                onChange={(m, list) => replace(i, { type: "group", match: m, conditions: list })}
              />
            ) : (
              <ConditionRow value={c} onChange={(v) => replace(i, v)} />
            )}
          </div>
          <IconButton
            icon={X}
            size={13}
            label={t(c.type === "group" ? "rules.removeGroup" : "rules.removeCondition")}
            disabled={depth === 0 && conditions.length === 1}
            onClick={() => remove(i)}
          />
        </div>
      ))}
      <div className="flex gap-2 pl-9">
        <Button size="sm" icon={Plus} onClick={() => onChange(match, [...conditions, newCondition()])}>
          {t("rules.addCondition")}
        </Button>
        {depth < MAX_DEPTH - 1 && (
          <Button
            size="sm"
            variant="ghost"
            icon={ListPlus}
            onClick={() => onChange(match, [...conditions, newGroup()])}
          >
            {t("rules.addGroup")}
          </Button>
        )}
      </div>
    </div>
  );
}
