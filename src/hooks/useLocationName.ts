import { useTranslation } from "react-i18next";
import { useLocations } from "./queries";

export function useLocationName() {
  const { t } = useTranslation();
  const { data } = useLocations();
  return (id: string | null | undefined) => data?.find((l) => l.id === id)?.name ?? t("common.unknownLocation");
}
