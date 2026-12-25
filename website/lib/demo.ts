import { DEMO_FILES, type CategoryId, type DemoFile, type DemoFolder } from "@/content/files";

export type DemoPhase = "idle" | "scanning" | "preview" | "organizing" | "done";
export interface PlanEntry {
  file: DemoFile;
  category: CategoryId;
  source: "local" | "ai";
  status: "move" | "protected";
}
export interface DemoState {
  folder: DemoFolder;
  ai: boolean;
  phase: DemoPhase;
  plan: PlanEntry[];
  /** Files moved so far. */
  moved: string[];
  /** True when the last thing that happened was an undo, so the interface can confirm it. */
  undone: boolean;
}
export type DemoAction =
  | { type: "selectFolder"; folder: DemoFolder }
  | { type: "setAi"; on: boolean }
  | { type: "scan" }
  | { type: "scanned" }
  | { type: "organize" }
  | { type: "moveNext" }
  | { type: "undo" }
  | { type: "reset" };

export const initialDemo: DemoState = { folder: "downloads", ai: false, phase: "idle", plan: [], moved: [], undone: false };

export function buildPlan(files: DemoFile[], ai: boolean): PlanEntry[] {
  return files.map((file) => {
    if (file.isProject) return { file, category: file.local, source: "local", status: "protected" };
    // Like the app: AI is only asked about files the local engine couldn't place precisely.
    const useAi = ai && file.ai !== undefined;
    return { file, category: useAi ? file.ai! : file.local, source: useAi ? "ai" : "local", status: "move" };
  });
}
export const toMove = (s: DemoState) => s.plan.filter((p) => p.status === "move");
export const isBusy = (s: DemoState) => s.phase === "scanning" || s.phase === "organizing";

export function demoReducer(s: DemoState, a: DemoAction): DemoState {
  switch (a.type) {
    case "selectFolder":
      return isBusy(s) ? s : { ...initialDemo, ai: s.ai, folder: a.folder };
    case "setAi":
      // A different engine means a different plan, so any preview is discarded.
      return isBusy(s) || s.phase === "done" ? s : { ...s, ai: a.on, phase: "idle", plan: [], undone: false };
    case "scan":
      return s.phase === "idle" ? { ...s, phase: "scanning", undone: false, plan: buildPlan(DEMO_FILES[s.folder], s.ai) } : s;
    case "scanned":
      return s.phase === "scanning" ? { ...s, phase: "preview" } : s;
    case "organize":
      return s.phase === "preview" ? { ...s, phase: "organizing", moved: [] } : s;
    case "moveNext": {
      if (s.phase !== "organizing") return s;
      const queue = toMove(s);
      const moved = [...s.moved, ...queue.slice(s.moved.length, s.moved.length + 1).map((p) => p.file.id)];
      return { ...s, moved, phase: moved.length >= queue.length ? "done" : "organizing" };
    }
    case "undo":
      return s.phase === "done" ? { ...s, phase: "idle", moved: [], plan: [], undone: true } : s;
    case "reset":
      return { ...initialDemo };
  }
}
export function report(s: DemoState) {
  const moving = toMove(s);
  return {
    moved: s.moved.length,
    categories: new Set(moving.map((p) => p.category)).size,
    protected: s.plan.length - moving.length,
    duplicates: s.plan.filter((p) => p.file.duplicateOf).length,
    ai: moving.filter((p) => p.source === "ai").length,
  };
}
