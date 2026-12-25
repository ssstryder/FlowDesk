import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";

export function OpenPrivacyButton() {
  const { t } = useTranslation();
  const open = useAction(() => api.openPrivacySettings());
  return <Button onClick={() => open.mutate()}>{t("locations.openPrivacy")}</Button>;
}
