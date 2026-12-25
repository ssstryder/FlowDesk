import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { NAV_ITEMS } from "@/lib/nav";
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
      const { open } = useUi.getState();
      const key = e.key.toLowerCase();
      const digit = Number(e.key);
      let run: (() => void) | undefined;
      if (e.shiftKey) {
        if (key === "o") run = () => open("quick", "organize");
        else if (key === "s") run = () => open("quick", "simulate");
        // On Portuguese keyboards "/" needs Shift.
        else if (key === "/") run = () => open("shortcuts");
      } else if (key === "k") run = () => open("palette");
      else if (key === "y") run = () => void navigate("/history");
      else if (key === ",") run = () => void navigate("/settings");
      else if (key === "b") run = cycleSidebar;
      else if (key === ".") run = cancelCurrent;
      else if (key === "/") run = () => open("shortcuts");
      else if (digit >= 1 && digit <= 9) run = () => void navigate(NAV_ITEMS[digit - 1]!.path);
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
