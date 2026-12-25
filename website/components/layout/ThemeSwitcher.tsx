"use client";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { Segmented } from "@/components/ui/Segmented";
import { useTheme } from "@/hooks/useTheme";
import { THEMES, type ThemeChoice } from "@/lib/theme";

const ICONS = { dark: Moon, light: Sun, system: Monitor };

/** Compact: one button that moves to the next option. */
export function ThemeButton() {
  const t = useTranslations("common");
  const [theme, setTheme] = useTheme();
  const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]!;
  const Icon = ICONS[theme];
  const label = t("themeNow", { current: t(`themes.${theme}`), next: t(`themes.${next}`) });
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      data-testid="theme-button"
      className="grid size-11 place-items-center rounded-[11px] text-ink2 transition-colors hover:bg-glass2 hover:text-ink"
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
export function ThemePicker({ name }: { name: string }) {
  const t = useTranslations("common");
  const [theme, setTheme] = useTheme();
  return (
    <Segmented<ThemeChoice>
      name={name}
      legend={t("theme")}
      value={theme}
      onChange={setTheme}
      options={THEMES.map((v) => ({ value: v, label: t(`themes.${v}`) }))}
    />
  );
}
