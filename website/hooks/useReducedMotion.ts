"use client";
import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
export const useReducedMotion = () =>
  useSyncExternalStore(
    (notify) => {
      const m = matchMedia(QUERY);
      m.addEventListener("change", notify);
      return () => m.removeEventListener("change", notify);
    },
    () => matchMedia(QUERY).matches,
    () => false,
  );
