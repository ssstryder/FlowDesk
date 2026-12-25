/** A small subset of the app's rule engine: same fields, operators and "first match wins" order. */
export type RuleField = "extension" | "name";
export type RuleOp = "equals" | "contains" | "startsWith" | "endsWith";
export interface RuleCondition {
  field: RuleField;
  op: RuleOp;
  value: string;
}
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function splitName(name: string): [stem: string, extension: string] {
  const i = name.lastIndexOf(".");
  return i > 0 ? [name.slice(0, i), name.slice(i + 1)] : [name, ""];
}
export function matchesCondition(name: string, c: RuleCondition): boolean {
  const value = fold(c.value.trim().replace(c.field === "extension" ? /^\./ : /^$/, ""));
  if (!value) return false;
  const [stem, ext] = splitName(name);
  const subject = fold(c.field === "extension" ? ext : c.op === "endsWith" && !value.includes(".") ? stem : name);
  switch (c.op) {
    case "equals":
      return subject === value;
    case "contains":
      return subject.includes(value);
    case "startsWith":
      return subject.startsWith(value);
    case "endsWith":
      return subject.endsWith(value);
  }
}
export const matchesRule = (name: string, conditions: RuleCondition[], match: "all" | "any") =>
  conditions.length > 0 && conditions[match === "all" ? "every" : "some"]((c) => matchesCondition(name, c));
