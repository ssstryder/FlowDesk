import { useTranslation } from "react-i18next";
import type { ProtectionProfile } from "@/types/ipc";

export function useProfileName() {
  const { t } = useTranslation();
  return (p: ProtectionProfile) => (p.builtin ? t(`profiles.names.${p.id}`, { defaultValue: p.name }) : p.name);
}
