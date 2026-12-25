import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { NAV_ITEMS } from "@/lib/nav";
import { modalOpen } from "@/lib/modal";
import { useUi } from "@/stores/ui";
import { useSettings } from "./useSettings";
import { useTaskControls } from "./useTaskControls";

export function useCycleSidebar() {
  const { settings, patch } = useSettings();
  const current = settings.appearance.sidebar;
  return () =>
    patch("appearance", { sidebar: current === "expanded" ? "icons" : current === "icons" ? "hidden" : "expanded" });
}

export function useShortcuts() {
  const navigate = useNavigate();
  const cycleSidebar = useCycleSidebar();
  const { cancelCurrent } = useTaskControls();
  const handler = useRef<(e: KeyboardEvent) => void>(undefined);

  useEffect(() => {
    handler.current = (e) => {
      if (!e.metaKey || e.altKey || e.ctrlKey) return;
      const { overlay, open: show } = useUi.getState();
      const covered = modalOpen();
      // One overlay may replace another, but nothing opens over a dialog or navigates away behind it.
      const open = (...args: Parameters<typeof show>) => (!covered || overlay) && show(...args);
      const go = (path: string) => !covered && void navigate(path);
      const key = e.key.toLowerCase();
      const digit = Number(e.key);
      let run: (() => unknown) | undefined;
      if (e.shiftKey) {
        if (key === "o") run = () => open("quick", "organize");
        else if (key === "s") run = () => open("quick", "simulate");
        // On Portuguese keyboards "/" needs Shift.
        else if (key === "/") run = () => open("shortcuts");
      } else if (key === "k") run = () => open("palette");
      else if (key === "y") run = () => go("/history");
      else if (key === ",") run = () => go("/settings");
      else if (key === "b") run = cycleSidebar;
      else if (key === ".") run = cancelCurrent;
      else if (key === "/") run = () => open("shortcuts");
      else if (digit >= 1 && digit <= 9) run = () => go(NAV_ITEMS[digit - 1]!.path);
      if (!run) return;
      e.preventDefault();
      run();
    };
  });

  useEffect(() => {
    const listener = (e: KeyboardEvent) => handler.current?.(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
