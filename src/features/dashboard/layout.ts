import type { WidgetLayout } from "@/types/ipc";

export const DEFAULT_LAYOUT: WidgetLayout[] = (
  [
    ["analyzed", "s"],
    ["organized", "s"],
    ["monitored", "s"],
    ["health", "s"],
    ["lastSession", "m"],
    ["activity", "m"],
    ["byCategory", "m"],
    ["recentOps", "m"],
    ["nextRun", "s"],
    ["reclaimable", "s"],
    ["oldFiles", "s"],
    ["largeFiles", "s"],
    ["storageUse", "s"],
    ["gemini", "s"],
    ["monitoring", "s"],
    ["duplicates", "s"],
    ["extensions", "m"],
    ["localVsAi", "m"],
    ["fileTypes", "m", false],
    ["apiUsage", "m", false],
  ] as [string, WidgetLayout["size"], boolean?][]
).map(([id, size, visible = true]) => ({ id, size, visible }));

/** Drops unknown widgets and appends new ones, so a saved layout survives app updates. */
export function mergeLayout(saved: WidgetLayout[] | null | undefined): WidgetLayout[] {
  if (!saved?.length) return DEFAULT_LAYOUT;
  const known = new Set(DEFAULT_LAYOUT.map((w) => w.id));
  const kept = saved.filter((w, i) => known.has(w.id) && saved.findIndex((x) => x.id === w.id) === i);
  const have = new Set(kept.map((w) => w.id));
  return [...kept, ...DEFAULT_LAYOUT.filter((w) => !have.has(w.id)).map((w) => ({ ...w, visible: false }))];
}
