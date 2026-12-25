import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import i18n from "@/i18n/config";
import { errorText } from "@/lib/errors";
import { api } from "@/services/api";
import { toast } from "@/stores/toast";
import type { Bootstrap, Settings } from "@/types/ipc";
import { useBootstrap } from "./queries";

let timer: ReturnType<typeof setTimeout> | undefined;
let pending: Settings | null = null;
let inFlight: Promise<void> = Promise.resolve();
let writes = 0;

/** True while a local change has not reached the backend yet; used to avoid overwriting it with older data. */
export const hasPendingSettings = () => pending !== null || writes > 0;

function flush(qc: QueryClient) {
  clearTimeout(timer);
  const next = pending;
  if (!next) return;
  pending = null;
  writes += 1;
  inFlight = inFlight
    .then(() => api.updateSettings(next))
    .then(
      (saved) => {
        writes -= 1;
        if (!hasPendingSettings()) qc.setQueryData<Bootstrap>(["bootstrap"], (b) => b && { ...b, settings: saved });
      },
      (e: unknown) => {
        writes -= 1;
        toast("error", errorText(i18n.t, e));
        void qc.invalidateQueries({ queryKey: ["bootstrap"] });
      },
    );
}

export function useBoot(): Bootstrap {
  const { data } = useBootstrap();
  if (!data) throw new Error("useBoot used before bootstrap finished");
  return data;
}

type Patch<K extends keyof Settings> = Partial<Settings[K]>;

export function useSettings() {
  const qc = useQueryClient();
  const { settings } = useBoot();
  /** Optimistic. Pass `delay` for sliders and text so only the last value is written. */
  const patch = useCallback(
    <K extends keyof Settings>(section: K, value: Patch<K>, delay = 0) => {
      const current = qc.getQueryData<Bootstrap>(["bootstrap"]);
      if (!current) return;
      const next: Settings = { ...current.settings, [section]: { ...current.settings[section], ...value } };
      qc.setQueryData<Bootstrap>(["bootstrap"], { ...current, settings: next });
      pending = next;
      clearTimeout(timer);
      if (delay > 0) timer = setTimeout(() => flush(qc), delay);
      else flush(qc);
    },
    [qc],
  );
  return { settings, patch };
}
