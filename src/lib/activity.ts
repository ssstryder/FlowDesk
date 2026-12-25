import type { Dashboard } from "@/types/ipc";

export type ActivityUnit = "day" | "week" | "month";
export type ActivityPoint = Dashboard["activity"][number];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** First day of the bucket that contains `day` (weeks start on Monday). */
export function bucketOf(day: string, unit: ActivityUnit): string {
  if (unit === "day") return day;
  if (unit === "month") return `${day.slice(0, 7)}-01`;
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
}

export function groupActivity(points: ActivityPoint[], unit: ActivityUnit): ActivityPoint[] {
  const out = new Map<string, ActivityPoint>();
  for (const p of [...points].sort((a, b) => a.day.localeCompare(b.day))) {
    const day = bucketOf(p.day.slice(0, 10), unit);
    const sum = out.get(day) ?? { day, moved: 0, local: 0, ai: 0 };
    out.set(day, { day, moved: sum.moved + p.moved, local: sum.local + p.local, ai: sum.ai + p.ai });
  }
  return [...out.values()].slice(unit === "day" ? -30 : -14);
}

/** Largest `keep` entries plus one "other" bucket. */
export function topWithRest<T>(items: T[], value: (t: T) => number, keep: number): { top: T[]; rest: T[] } {
  const sorted = items.filter((i) => value(i) > 0).sort((a, b) => value(b) - value(a));
  return { top: sorted.slice(0, keep), rest: sorted.slice(keep) };
}
