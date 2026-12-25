import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Row } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { useSettings } from "@/hooks/useSettings";
import { ColorPicker } from "./ColorPicker";

/** Theme and accent, shared by onboarding and settings. */
export function AppearanceBasics() {
  const { t } = useTranslation();
  const { settings, patch } = useSettings();
  const { theme, accent } = settings.appearance;
  return (
    <>
      <Row label={t("settings.appearance.theme")}>
        <Segmented
          label={t("settings.appearance.theme")}
          value={theme}
          onChange={(v) => patch("appearance", { theme: v })}
          options={[
            { value: "system", label: t("settings.appearance.themes.system"), icon: Monitor },
            { value: "light", label: t("settings.appearance.themes.light"), icon: Sun },
            { value: "dark", label: t("settings.appearance.themes.dark"), icon: Moon },
          ]}
        />
      </Row>
      <Row label={t("settings.appearance.accent")}>
        <ColorPicker
          value={accent}
          label={t("settings.appearance.accent")}
          onChange={(v) => patch("appearance", { accent: v }, 200)}
        />
      </Row>
    </>
  );
}
