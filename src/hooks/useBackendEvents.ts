import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api, on } from "@/services/api";
import { modalOpen } from "@/lib/modal";
import { useTasks } from "@/stores/tasks";
import { useUi } from "@/stores/ui";
import { hasPendingSettings } from "./useSettings";
import { invalidateEntity } from "./queries";

/** The one subscription to backend events. Mounted once per window. */
export function useBackendEvents(navigate: (route: string) => void) {
  const qc = useQueryClient();
  useEffect(() => {
    const { upsert, load } = useTasks.getState();
    const { setDropHover, setDrop } = useUi.getState();
    // A new drop may replace the drop sheet, but never cover another dialog.
    const canDrop = () => useUi.getState().drop !== null || !modalOpen();
    const subs = [
      on("task:update", upsert),
      on("data:changed", ({ entity }) => invalidateEntity(qc, entity, hasPendingSettings() ? ["bootstrap"] : [])),
      on("notification:new", () => invalidateEntity(qc, "notifications")),
      on("drop:hover", ({ active }) => setDropHover(active && canDrop())),
      on("drop:paths", (drop) => (canDrop() ? setDrop(drop) : setDropHover(false))),
      on("navigate", ({ route }) => navigate(route)),
    ];
    api.tasks().then(load, () => load([]));
    return () => {
      for (const sub of subs) void sub.then((off) => off());
    };
  }, [qc, navigate]);
}
