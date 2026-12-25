import { useTranslation } from "react-i18next";
import type { Notification } from "@/types/ipc";

/** `reason` arrives as an error code, so it is translated before interpolation. */
export function useNotificationText() {
  const { t } = useTranslation();
  return (n: Notification) =>
    t(n.titleKey, {
      ...n.params,
      location: n.params.location ?? "FlowDesk",
      reason: n.params.reason ? t(`errors.${n.params.reason}`, { defaultValue: n.params.reason }) : t("errors.unknown"),
      count: Number(n.params.count ?? n.params.conflicts ?? n.params.moved ?? n.count),
      defaultValue: t(`notifications.kindNames.${n.kind}`, { defaultValue: n.kind }),
    });
}
