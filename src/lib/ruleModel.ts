import type { RuleAction, RuleCondition, RuleField, RuleInput, RuleOp } from "@/types/ipc";

export type ValueKind = "text" | "category" | "size" | "days" | "date" | "confidence";
export const FIELD_KIND: Record<RuleField, ValueKind> = {
  extension: "text",
  name: "text",
  mime: "text",
  category: "category",
  subcategory: "category",
  size: "size",
  createdAt: "date",
  modifiedAt: "date",
  ageDays: "days",
  path: "text",
  metadata: "text",
  confidence: "confidence",
};
export const FIELDS = Object.keys(FIELD_KIND) as RuleField[];
const TEXT_OPS: RuleOp[] = ["equals", "notEquals", "contains", "startsWith", "endsWith", "matches"];
const NUMBER_OPS: RuleOp[] = ["gt", "lt", "equals"];
export const opsFor = (field: RuleField): RuleOp[] => {
  const kind = FIELD_KIND[field];
  return kind === "text" ? TEXT_OPS : kind === "category" ? ["equals", "notEquals"] : NUMBER_OPS;
};
export const defaultValue = (field: RuleField): string =>
  ({ text: "", category: "documents", size: "10000000", days: "30", date: "", confidence: "0.6" })[FIELD_KIND[field]];

type Condition = Extract<RuleCondition, { type: "condition" }>;
type Group = Extract<RuleCondition, { type: "group" }>;
export const newCondition = (): Condition => ({ type: "condition", field: "extension", op: "equals", value: "" });
export const newGroup = (): Group => ({ type: "group", match: "any", conditions: [newCondition()] });

/** A new kind of value starts from its own first operator and default value. */
export const changeField = (c: Condition, field: RuleField): Condition =>
  FIELD_KIND[field] === FIELD_KIND[c.field]
    ? { ...c, field }
    : { type: "condition", field, op: opsFor(field)[0]!, value: defaultValue(field) };

/** Dates read better as "after" and "before" than as "greater" and "less". */
export const opLabel = (field: RuleField, op: RuleOp): string =>
  FIELD_KIND[field] === "date" && (op === "gt" || op === "lt") ? `${op}Date` : op;

const conditionOk = (c: RuleCondition): boolean =>
  c.type === "group" ? c.conditions.length > 0 && c.conditions.every(conditionOk) : c.value.trim() !== "";
const actionOk = (a: RuleAction): boolean =>
  a.type === "moveToFolder" ? a.destinationId !== "" : "categoryId" in a ? a.categoryId !== "" : true;
export type RuleProblem = "name" | "conditions" | "actions";
export function ruleProblems(r: RuleInput): RuleProblem[] {
  const out: RuleProblem[] = [];
  if (!r.name.trim()) out.push("name");
  if (!r.conditions.length || !r.conditions.every(conditionOk)) out.push("conditions");
  if (!r.actions.length || !r.actions.every(actionOk)) out.push("actions");
  return out;
}

export const ACTION_TYPES: RuleAction["type"][] = [
  "moveToCategory",
  "moveToFolder",
  "assignCategory",
  "groupByDate",
  "excludeAi",
  "ignore",
  "protect",
];
export function newAction(type: RuleAction["type"]): RuleAction {
  switch (type) {
    case "moveToCategory":
    case "assignCategory":
      return { type, categoryId: "documents" };
    case "moveToFolder":
      return { type, destinationId: "", subfolder: "" };
    case "groupByDate":
      return { type, by: "year" };
    default:
      return { type };
  }
}
