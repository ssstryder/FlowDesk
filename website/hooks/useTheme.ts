"use client";
import { useSyncExternalStore } from "react";
import { site } from "@/config/product";
import { readTheme, setTheme, subscribeTheme, type ThemeChoice } from "@/lib/theme";

export function useTheme(): [ThemeChoice, (t: ThemeChoice) => void] {
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => readTheme(site.defaultTheme),
    () => site.defaultTheme,
  );
  return [theme, setTheme];
}
