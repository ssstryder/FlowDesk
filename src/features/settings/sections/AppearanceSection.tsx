import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { Slider } from "@/components/ui/Fields";
import { AppearanceBasics } from "@/components/widgets/AppearanceBasics";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";
import { api } from "@/services/api";
import { useQueryClient } from "@tanstack/react-query";
import { SelectRow, SwitchRow } from "../SettingRows";

export function AppearanceSection() {
  const { t } = useTranslation();
  const f = useFormat();
  const qc = useQueryClient();
  const { settings, patch } = useSettings();
  const a = settings.appearance;
  const reset = useAction(() => api.clearData("appearance"), {
    success: t("settings.appearance.resetDone"),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["bootstrap"] }),
  });
  return (
    <>
      <Card>
        <AppearanceBasics />
        <SelectRow
          label={t("settings.appearance.density")}
          value={a.density}
          onChange={(density) => patch("appearance", { density })}
          options={(["comfortable", "compact"] as const).map((v) => ({
            value: v,
            label: t(`settings.appearance.densities.${v}`),
          }))}
        />
        <SelectRow
          label={t("settings.appearance.sidebar")}
          value={a.sidebar}
          onChange={(sidebar) => patch("appearance", { sidebar })}
          options={(["expanded", "icons", "hidden"] as const).map((v) => ({
            value: v,
            label: t(`settings.appearance.sidebars.${v}`),
          }))}
        />
      </Card>
      <Card title={t("settings.appearance.glassTitle")}>
        <SwitchRow
          label={t("settings.appearance.transparency")}
          hint={t("settings.appearance.transparencyHint")}
          checked={a.transparency}
          onChange={(transparency) => patch("appearance", { transparency })}
        />
        <Row label={t("settings.appearance.glass")}>
          <Slider
            value={a.glass}
            min={0}
            max={100}
            disabled={!a.transparency}
            format={(v) => f.percent(v / 100)}
            label={t("settings.appearance.glass")}
            onChange={(glass) => patch("appearance", { glass }, 350)}
          />
        </Row>
        <Row label={t("settings.appearance.blur")}>
          <Slider
            value={a.blur}
            min={0}
            max={40}
            disabled={!a.transparency}
            format={(v) => `${v} px`}
            label={t("settings.appearance.blur")}
            onChange={(blur) => patch("appearance", { blur }, 350)}
          />
        </Row>
      </Card>
      <Card title={t("settings.appearance.accessibility")}>
        <SwitchRow
          label={t("settings.appearance.highContrast")}
          checked={a.highContrast}
          onChange={(highContrast) => patch("appearance", { highContrast })}
        />
        <SwitchRow
          label={t("settings.appearance.animations")}
          checked={a.animations}
          onChange={(animations) => patch("appearance", { animations })}
        />
        <SwitchRow
          label={t("settings.appearance.reducedMotion")}
          hint={t("settings.appearance.reducedMotionHint")}
          checked={a.reducedMotion}
          onChange={(reducedMotion) => patch("appearance", { reducedMotion })}
        />
      </Card>
      <Button icon={RotateCcw} busy={reset.isPending} onClick={() => reset.mutate()}>
        {t("settings.appearance.reset")}
      </Button>
    </>
  );
}
