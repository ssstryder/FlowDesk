import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { useAiStatus } from "@/hooks/queries";
import { useSettings } from "@/hooks/useSettings";
import { SwitchRow } from "../SettingRows";

export function AiSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const state = useAiStatus().data?.state ?? "disabled";
  const { settings, patch } = useSettings();
  return (
    <Card>
      <SwitchRow
        label={t("ai.enable")}
        hint={t("ai.enableHint")}
        checked={settings.ai.enabled}
        onChange={(enabled) => patch("ai", { enabled })}
      />
      <Row label={t(`ai.state.${state}`)} hint={t("settings.ai.more")}>
        <Button variant="primary" onClick={() => void navigate("/ai")}>
          {t("settings.ai.open")}
        </Button>
      </Row>
    </Card>
  );
}
