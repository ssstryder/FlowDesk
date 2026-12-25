import { useEffect, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { resolveLanguage } from "@/i18n/config";
import { isHex, readableOn } from "@/lib/color";
import type { Bootstrap } from "@/types/ipc";

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
  );
}

/** Applies appearance and language settings to <html>. Returns whether motion is allowed. */
export function useAppearance(boot: Bootstrap | undefined): boolean {
  const { i18n } = useTranslation();
  const prefersDark = useMedia("(prefers-color-scheme: dark)");
  const prefersReduced = useMedia("(prefers-reduced-motion: reduce)");
  const a = boot?.settings.appearance;
  const theme = !a || a.theme === "system" ? (prefersDark ? "dark" : "light") : a.theme;
  const motion = !prefersReduced && (!a || (a.animations && !a.reducedMotion));
  const language = boot ? resolveLanguage(boot.settings.general.language, boot.systemLocale) : null;

  useEffect(() => {
    const { dataset, style } = document.documentElement;
    dataset.theme = theme;
    dataset.motion = motion ? "on" : "off";
    if (!a) return;
    dataset.density = a.density;
    dataset.contrast = a.highContrast ? "high" : "normal";
    dataset.transparency = a.transparency ? "on" : "off";
    if (isHex(a.accent)) {
      style.setProperty("--accent", a.accent);
      style.setProperty("--accent-on", readableOn(a.accent));
    }
    // Inline values would beat the solid fallback in the stylesheet, so they are removed when it applies.
    if (a.transparency) {
      style.setProperty("--glass", String(a.glass));
      style.setProperty("--blur", `${a.blur}px`);
    } else {
      style.removeProperty("--glass");
      style.removeProperty("--blur");
    }
  }, [a, theme, motion]);

  useEffect(() => {
    if (!language) return;
    document.documentElement.lang = language;
    if (i18n.language !== language) void i18n.changeLanguage(language);
  }, [language, i18n]);

  return motion;
}
