export type RangePreset = "day" | "week" | "month" | "custom";
export const toDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Inclusive local days, YYYY-MM-DD. */
export function presetRange(preset: Exclude<RangePreset, "custom">, today = new Date()): { from: string; to: string } {
  const from = new Date(today);
  if (preset === "week") from.setDate(from.getDate() - 6);
  if (preset === "month") from.setDate(from.getDate() - 29);
  return { from: toDay(from), to: toDay(today) };
}

/** The backend expects instants: from the start of the first local day to the end of the last one. */
export const toInstants = ({ from, to }: { from: string; to: string }): [string, string] => [
  new Date(`${from}T00:00:00`).toISOString(),
  new Date(`${to}T23:59:59.999`).toISOString(),
];

export const isSameDay = (from: string, to: string) => toDay(new Date(from)) === toDay(new Date(to));
