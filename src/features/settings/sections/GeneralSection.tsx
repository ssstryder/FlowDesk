import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { useAction } from "@/hooks/useAction";
import { useBoot, useSettings } from "@/hooks/useSettings";
import { api } from "@/services/api";
import type { Bootstrap } from "@/types/ipc";
import { SelectRow, SwitchRow } from "../SettingRows";

export function GeneralSection() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { autostart } = useBoot();
  const { settings, patch } = useSettings();
  const g = settings.general;
  const setAutostart = useAction(api.setAutostart, {
    onSuccess: (on) => qc.setQueryData<Bootstrap>(["bootstrap"], (b) => b && { ...b, autostart: on }),
  });
  const clear = useAction(() => api.clearSearchHistory(), {
    success: t("settings.general.historyCleared"),
    onSuccess: () => qc.removeQueries({ queryKey: ["searchHistory"] }),
  });
  return (
    <>
      <Card>
        <SelectRow
          label={t("settings.general.language")}
          value={g.language}
          onChange={(language) => patch("general", { language })}
          options={(["auto", "pt-PT", "en"] as const).map((v) => ({ value: v, label: t(`languages.${v}`) }))}
        />
        <SwitchRow
          label={t("settings.general.autostart")}
          checked={autostart}
          disabled={setAutostart.isPending}
          onChange={(v) => setAutostart.mutate(v)}
        />
        <SelectRow
          label={t("settings.general.close")}
          hint={t("settings.general.closeHint")}
          value={g.closeBehavior}
          onChange={(closeBehavior) => patch("general", { closeBehavior })}
          options={(["background", "quit"] as const).map((v) => ({
            value: v,
            label: t(`settings.general.closeOptions.${v}`),
          }))}
        />
      </Card>
      <Card title={t("nav.search")}>
        <SwitchRow
          label={t("settings.general.searchHistory")}
          hint={t("settings.general.searchHistoryHint")}
          checked={g.searchHistory}
          onChange={(searchHistory) => patch("general", { searchHistory })}
        />
        <Row label={t("settings.general.clearHistory")}>
          <Button busy={clear.isPending} onClick={() => clear.mutate()}>
            {t("settings.data.clear")}
          </Button>
        </Row>
      </Card>
      <Card>
        <Row label={t("settings.general.onboarding")} hint={t("settings.general.onboardingHint")}>
          <Button onClick={() => void navigate("/onboarding")}>{t("common.open")}</Button>
        </Row>
      </Card>
    </>
  );
}
