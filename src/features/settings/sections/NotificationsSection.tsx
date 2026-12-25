import { useTranslation } from "react-i18next";
import { Card, Row } from "@/components/ui/Card";
import { TextInput } from "@/components/ui/Fields";
import { useSettings } from "@/hooks/useSettings";
import { NumberRow, SwitchRow } from "../SettingRows";

export const NOTIFICATION_KINDS = [
  "organize_done",
  "organize_partial",
  "error",
  "file_protected",
  "conflict_resolved",
  "monitoring_started",
  "monitoring_paused",
  "ai_limit",
  "ai_connection",
  "recovery_needed",
  "update_available",
  "backup_done",
];

export function NotificationsSection() {
  const { t } = useTranslation();
  const { settings, patch } = useSettings();
  const n = settings.notifications;
  // An empty time would be rejected by the backend, so clearing the field is ignored.
  const time = (key: "quietStart" | "quietEnd") => (v: string) => v && patch("notifications", { [key]: v }, 400);
  return (
    <>
      <Card title={t("settings.notifications.macos")}>
        <SwitchRow
          label={t("settings.notifications.native")}
          hint={t("settings.notifications.nativeHint")}
          checked={n.native}
          onChange={(native) => patch("notifications", { native })}
        />
        <NumberRow
          label={t("settings.notifications.max")}
          hint={t("settings.notifications.maxHint")}
          value={n.maxNativePerHour}
          min={0}
          max={200}
          onChange={(maxNativePerHour) => patch("notifications", { maxNativePerHour })}
        />
        <SwitchRow
          label={t("monitoring.quiet")}
          hint={t("monitoring.quietHint")}
          checked={n.quietEnabled}
          onChange={(quietEnabled) => patch("notifications", { quietEnabled })}
        />
        {n.quietEnabled && (
          <Row label={t("settings.notifications.period")}>
            <TextInput
              type="time"
              value={n.quietStart}
              onChange={time("quietStart")}
              aria-label={t("settings.notifications.start")}
            />
            <span className="text-text2">{t("reports.until")}</span>
            <TextInput
              type="time"
              value={n.quietEnd}
              onChange={time("quietEnd")}
              aria-label={t("settings.notifications.end")}
            />
          </Row>
        )}
      </Card>
      <Card title={t("settings.notifications.kinds")} description={t("settings.notifications.kindsHint")}>
        {NOTIFICATION_KINDS.map((k) => (
          <SwitchRow
            key={k}
            label={t(`notifications.kindNames.${k}`)}
            checked={!n.disabledKinds.includes(k)}
            onChange={(on) =>
              patch("notifications", {
                disabledKinds: on ? n.disabledKinds.filter((x) => x !== k) : [...n.disabledKinds, k],
              })
            }
          />
        ))}
      </Card>
    </>
  );
}
