import { CircleCheck, CircleSlash, FolderX, Lock, CirclePause } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/Badge";
import type { Location } from "@/types/ipc";

export function LocationStatusBadge({ location: l }: { location: Location }) {
  const { t } = useTranslation();
  if (l.status === "ok" && !l.enabled) return <Badge icon={CirclePause}>{t("locations.status.disabled")}</Badge>;
  const [tone, icon] =
    l.status === "ok"
      ? (["success", CircleCheck] as const)
      : l.status === "missing"
        ? (["error", FolderX] as const)
        : l.status === "denied"
          ? (["error", Lock] as const)
          : (["warning", CircleSlash] as const);
  return (
    <Badge tone={tone} icon={icon}>
      {t(`locations.status.${l.status}`)}
    </Badge>
  );
}
