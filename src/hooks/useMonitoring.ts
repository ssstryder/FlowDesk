import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import type { Bootstrap } from "@/types/ipc";
import { useLocations } from "./queries";
import { useAction } from "./useAction";
import { useBoot } from "./useSettings";

export type MonitoringState = "active" | "paused" | "idle";

/** Global monitoring state: "idle" means that no location has a schedule. */
export function useMonitoring() {
  const qc = useQueryClient();
  const { monitoringPaused } = useBoot();
  const watched = (useLocations().data ?? []).filter(
    (l) => l.enabled && !["off", "manual"].includes(l.settings.watch.mode),
  );
  const set = useAction(api.setMonitoringPaused, {
    onSuccess: (_, paused) => qc.setQueryData<Bootstrap>(["bootstrap"], (b) => b && { ...b, monitoringPaused: paused }),
  });
  const state: MonitoringState = monitoringPaused ? "paused" : watched.length ? "active" : "idle";
  return { state, watched, paused: monitoringPaused, busy: set.isPending, toggle: () => set.mutate(!monitoringPaused) };
}
