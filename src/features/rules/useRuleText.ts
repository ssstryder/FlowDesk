import { useTranslation } from "react-i18next";
import { useDestinations } from "@/hooks/queries";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { FIELD_KIND, opLabel } from "@/lib/ruleModel";
import type { RuleAction, RuleCondition, RuleInput } from "@/types/ipc";

/** Reads a rule back as a sentence. */
export function useRuleText() {
  const { t } = useTranslation();
  const f = useFormat();
  const categories = useCategories();
  const destinations = useDestinations().data;

  const value = (c: Extract<RuleCondition, { type: "condition" }>) => {
    const kind = FIELD_KIND[c.field];
    if (kind === "category") return categories.fullName(c.value);
    if (kind === "size") return f.bytes(Number(c.value));
    if (kind === "date") return f.date(c.value);
    if (kind === "confidence") return f.percent(Number(c.value));
    if (kind === "days") return c.value;
    return `“${c.value}”`;
  };
  const condition = (c: RuleCondition): string =>
    c.type === "group"
      ? `(${join(c.conditions, c.match)})`
      : `${t(`rules.fields.${c.field}`)} ${t(`rules.ops.${opLabel(c.field, c.op)}`)} ${value(c)}`;
  const join = (list: RuleCondition[], match: "all" | "any"): string =>
    list.map(condition).join(` ${t(`rules.join.${match}`)} `);
  const action = (a: RuleAction): string => {
    if (a.type === "moveToCategory" || a.type === "assignCategory")
      return t(`rules.actionText.${a.type}`, { category: categories.fullName(a.categoryId) });
    if (a.type === "moveToFolder") {
      const label = destinations?.find((d) => d.id === a.destinationId)?.label ?? t("destination.missing");
      return t("rules.actionText.moveToFolder", { folder: a.subfolder ? `${label}/${a.subfolder}` : label });
    }
    if (a.type === "groupByDate") return t(`rules.actionText.${a.by}`);
    return t(`rules.actionText.${a.type}`);
  };
  return {
    summary: (r: Pick<RuleInput, "conditions" | "match" | "actions">) =>
      `${t("rules.if")} ${join(r.conditions, r.match)} → ${r.actions.map(action).join(", ")}`,
  };
}
