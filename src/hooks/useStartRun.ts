import { useNavigate } from "react-router";
import { api } from "@/services/api";
import { useAction } from "./useAction";

export type RunMode = "organize" | "simulate" | "reanalyze";

/** Starts organising, simulating or reanalysing a location and opens its live progress. */
export function useStartRun() {
  const navigate = useNavigate();
  return useAction(
    ({ locationId, mode }: { locationId: string; mode: RunMode }) =>
      (mode === "organize" ? api.organize : mode === "simulate" ? api.simulate : api.reanalyzeUnknown)(locationId),
    {
      onSuccess: (taskId, { locationId }) =>
        void navigate(`/organize?location=${encodeURIComponent(locationId)}&task=${encodeURIComponent(taskId)}`),
    },
  );
}
