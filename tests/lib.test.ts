import { describe, expect, it } from "vitest";
import { presetRange, toInstants } from "@/features/reports/range";
import { mergeLayout, DEFAULT_LAYOUT } from "@/features/dashboard/layout";
import { withMode } from "@/components/widgets/watchMode";
import { createFormatters } from "@/lib/format";
import { changeField, newAction, newCondition, opsFor, ruleProblems } from "@/lib/ruleModel";
import { emptyRule } from "@/lib/ruleDefaults";
import { location } from "./mock/state";

describe("report range", () => {
  it("covers whole local days as instants", () => {
    const [from, to] = toInstants(presetRange("week", new Date(2026, 10, 10, 15)));
    expect(new Date(from)).toEqual(new Date(2026, 10, 4));
    expect(new Date(to)).toEqual(new Date(2026, 10, 10, 23, 59, 59, 999));
  });
});

describe("rule model", () => {
  it("resets operator and value when the field changes kind", () => {
    const c = { ...newCondition(), op: "contains" as const, value: "abc" };
    expect(changeField(c, "name")).toMatchObject({ op: "contains", value: "abc" });
    expect(changeField(c, "size")).toMatchObject({ op: "gt", value: "10000000" });
    expect(opsFor("category")).toEqual(["equals", "notEquals"]);
  });

  it("reports what is missing, including inside groups", () => {
    const rule = {
      ...emptyRule(),
      name: "",
      conditions: [{ type: "group" as const, match: "any" as const, conditions: [newCondition()] }],
      actions: [newAction("moveToFolder")],
    };
    expect(ruleProblems(rule)).toEqual(["name", "conditions", "actions"]);
  });
});

describe("dashboard layout", () => {
  it("drops unknown widgets and keeps new ones hidden", () => {
    const merged = mergeLayout([
      { id: "health", size: "m", visible: true },
      { id: "removed-widget", size: "s", visible: true },
    ]);
    expect(merged[0]).toEqual({ id: "health", size: "m", visible: true });
    expect(merged).toHaveLength(DEFAULT_LAYOUT.length);
    expect(merged.slice(1).every((w) => !w.visible)).toBe(true);
  });
});

describe("watch mode", () => {
  it("never leaves a schedule without a time or day", () => {
    const watch = { ...location("a", "A", "folder", "custom").settings.watch, times: [], weekdays: [] };
    expect(withMode(watch, "custom")).toMatchObject({ mode: "custom", times: ["18:00"], weekdays: [1, 2, 3, 4, 5] });
  });
});

describe("formatters", () => {
  it("never rounds a small share down to zero", () => {
    const f = createFormatters("en");
    expect(f.percent(0.001)).toBe("<1%");
    expect(f.percent(0)).toBe("0%");
  });
});
