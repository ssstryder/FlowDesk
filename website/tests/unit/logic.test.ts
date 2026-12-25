import { describe, expect, it } from "vitest";
import { DEMO_FILES } from "@/content/files";
import { buildPlan, demoReducer, initialDemo, report, toMove, type DemoAction, type DemoState } from "@/lib/demo";
import { flowPoint } from "@/lib/flow";
import { matchesCondition, matchesRule } from "@/lib/rules";
import { treemap } from "@/lib/treemap";

const run = (s: DemoState, ...actions: DemoAction[]) => actions.reduce(demoReducer, s);
const finish = (s: DemoState) => {
  while (s.phase === "organizing") s = demoReducer(s, { type: "moveNext" });
  return s;
};

describe("demo", () => {
  it("only moves files after a preview", () => {
    expect(run(initialDemo, { type: "organize" })).toEqual(initialDemo);
    expect(run(initialDemo, { type: "scan" }, { type: "organize" }).phase).toBe("scanning");
  });
  it("moves every file once and reports it", () => {
    const s = finish(run(initialDemo, { type: "scan" }, { type: "scanned" }, { type: "organize" }));
    expect(s.phase).toBe("done");
    expect(new Set(s.moved).size).toBe(DEMO_FILES.downloads.length);
    expect(report(s)).toMatchObject({ moved: 10, duplicates: 1, protected: 0, ai: 0 });
  });
  it("never moves a protected project", () => {
    const s = finish(run(initialDemo, { type: "selectFolder", folder: "desktop" }, { type: "scan" }, { type: "scanned" }, { type: "organize" }));
    expect(s.moved).not.toContain("k4");
    expect(report(s).protected).toBe(1);
  });
  it("undo restores everything and ignores a second undo", () => {
    const s = finish(run(initialDemo, { type: "scan" }, { type: "scanned" }, { type: "organize" }));
    const back = demoReducer(s, { type: "undo" });
    expect(back).toMatchObject({ phase: "idle", moved: [], undone: true });
    expect(demoReducer(back, { type: "undo" })).toBe(back);
  });
  it("AI is only asked about uncertain files, and changing it drops the preview", () => {
    const ai = buildPlan(DEMO_FILES.downloads, true).filter((p) => p.source === "ai");
    expect(ai.map((p) => p.file.id)).toEqual(["d8", "d9"]);
    expect(run(initialDemo, { type: "scan" }, { type: "scanned" }, { type: "setAi", on: true })).toMatchObject({ phase: "idle", plan: [], ai: true });
  });
  it("can't change folder in the middle of a run", () => {
    const s = run(initialDemo, { type: "scan" });
    expect(demoReducer(s, { type: "selectFolder", folder: "documents" })).toBe(s);
    expect(toMove(s)).toHaveLength(10);
  });
});

describe("rules", () => {
  it.each([
    ["invoice_2026.pdf", "extension", "equals", ".PDF", true],
    ["Fatura_Março.pdf", "name", "contains", "marco", true],
    ["report_final.docx", "name", "endsWith", "final", true],
    ["report.pdf", "name", "startsWith", "invoice", false],
    ["report.pdf", "name", "contains", "  ", false],
  ] as const)("%s %s %s %s", (name, field, op, value, expected) => expect(matchesCondition(name, { field, op, value })).toBe(expected));
  it("combines with all or any", () => {
    const c = [{ field: "extension", op: "equals", value: "pdf" }, { field: "name", op: "contains", value: "invoice" }] as const;
    expect(matchesRule("report.pdf", [...c], "all")).toBe(false);
    expect(matchesRule("report.pdf", [...c], "any")).toBe(true);
    expect(matchesRule("report.pdf", [], "all")).toBe(false);
  });
});

it("treemap areas are proportional and stay inside the frame", () => {
  const r = treemap([{ value: 50 }, { value: 30 }, { value: 20 }]);
  for (const n of r) {
    expect((n.w * n.h) / 100).toBeCloseTo(n.item.value, 6);
    expect(n.x + n.w).toBeLessThanOrEqual(100.0001);
    expect(n.y + n.h).toBeLessThanOrEqual(100.0001);
  }
});

it("flow lines end parallel", () => {
  const shape = { from: 0.5, to: 0.5, spread: 0.4, chaos: 0.6, start: 0.1, end: 0.6 };
  const at = (v: number, t: number) => flowPoint(shape, v, t, 3).y;
  expect(at(0, 0.7)).toBeCloseTo(at(0, 1), 9);
  expect(at(1, 1) - at(0, 1)).toBeCloseTo(0.4, 9);
});
