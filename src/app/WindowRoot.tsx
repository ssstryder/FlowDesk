import { useCallback } from "react";
import { Outlet, useNavigate } from "react-router";
import { useBackendEvents } from "@/hooks/useBackendEvents";

/** Common root of the main window and the menu bar panel. */
export function WindowRoot() {
  const navigate = useNavigate();
  const go = useCallback(
    (route: string) => {
      // The panel stays on its own page; `navigate` events are meant for the main window.
      if (!window.location.hash.startsWith("#/tray")) void navigate(route);
    },
    [navigate],
  );
  useBackendEvents(go);
  return <Outlet />;
}
