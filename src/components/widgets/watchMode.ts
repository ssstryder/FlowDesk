import type { WatchSettings } from "@/types/ipc";

export const WATCH_MODES: WatchSettings["mode"][] = ["off", "manual", "instant", "interval", "daily", "custom"];
/** What a schedule still needs before it can be saved. */
export function watchProblem(w: WatchSettings): "noTimes" | "noDays" | null {
  if ((w.mode === "daily" || w.mode === "custom") && w.times.length === 0) return "noTimes";
  return w.mode === "custom" && w.weekdays.length === 0 ? "noDays" : null;
}
/** Changing to a scheduled mode fills in a time so the schedule is never empty. */
export const withMode = (w: WatchSettings, mode: WatchSettings["mode"]): WatchSettings => ({
  ...w,
  mode,
  times: (mode === "daily" || mode === "custom") && w.times.length === 0 ? ["18:00"] : w.times,
  weekdays: mode === "custom" && w.weekdays.length === 0 ? [1, 2, 3, 4, 5] : w.weekdays,
  intervalMinutes: mode === "interval" && w.intervalMinutes < 1 ? 60 : w.intervalMinutes,
});
