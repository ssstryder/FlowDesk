import type { PlanItem } from "@/types/ipc";

export type PlanStatus = "all" | PlanItem["status"];
export type PlanFlag = "" | "lowConfidence" | "renamed" | "unknown";
export interface PlanFilter {
  status: PlanStatus;
  query: string;
  flag: PlanFlag;
}

export function filterPlan(items: PlanItem[], { status, query, flag }: PlanFilter): PlanItem[] {
  const q = query.trim().toLowerCase();
  return items.filter(
    (i) =>
      (status === "all" || i.status === status) &&
      (!flag || i[flag]) &&
      (!q || i.name.toLowerCase().includes(q) || (i.destPath ?? "").toLowerCase().includes(q)),
  );
}

/** Only files that would move, or were left because the type is unclear, can be given a category by hand. */
export const canOverride = (i: PlanItem) => i.status === "move" || i.unknown || i.lowConfidence;

export function sortPlan(items: PlanItem[], id: string, desc: boolean): PlanItem[] {
  const by: Record<string, (a: PlanItem, b: PlanItem) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    size: (a, b) => a.size - b.size,
    confidence: (a, b) => (a.confidence ?? -1) - (b.confidence ?? -1),
    destination: (a, b) => (a.destPath ?? "").localeCompare(b.destPath ?? ""),
  };
  const compare = by[id];
  return compare ? [...items].sort((a, b) => (desc ? -compare(a, b) : compare(a, b))) : items;
}
