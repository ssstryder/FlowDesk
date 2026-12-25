import { Cloud, CloudOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAiStatus } from "@/hooks/queries";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";

const LOCAL = ["files", "history", "settings", "key", "logs", "telemetry"] as const;

export default function PrivacyPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { fullName } = useCategories();
  const status = useAiStatus();
  const { ai } = settings;
  // With Gemini off or level 0 nothing is sent, whatever the status says. Otherwise it depends on the key.
  const allowed = ai.enabled && ai.privacyLevel > 0;
  const sends = allowed && !!status.data?.hasKey;
  const Icon = sends ? Cloud : CloudOff;
  const never = [...ai.excludedCategories.map(fullName), ...ai.excludedExtensions.map((e) => `.${e}`)];
  return (
    <Page title={t("nav.privacy")} width="normal" description={t("privacy.intro")}>
      <Card
        title={t("privacy.nowTitle")}
        actions={<Button onClick={() => void navigate("/ai")}>{t("privacy.change")}</Button>}
      >
        <QueryView compact query={allowed ? status : { ...status, data: null }}>
          {() => (
            <div className="flex items-start gap-3">
              <Icon
                size={20}
                className={sends ? "mt-0.5 shrink-0 text-warning-text" : "mt-0.5 shrink-0 text-success-text"}
                aria-hidden
              />
              <div className="space-y-2">
                <p className="font-medium">{t(sends ? "privacy.sends" : "privacy.nothing")}</p>
                {sends ? (
                  <>
                    <p className="text-text2">
                      {t(`ai.levels.${ai.privacyLevel}.body`, { bytes: f.bytes(ai.maxExcerptBytes) })}
                    </p>
                    <p className="text-text2">{t("ai.secrets")}</p>
                    <p className="text-text2">{t("ai.noticeData")}</p>
                    {never.length > 0 && (
                      <p className="text-text2">{t("privacy.never", { items: never.join(", ") })}</p>
                    )}
                  </>
                ) : (
                  <p className="text-text2">
                    {t(!ai.enabled ? "privacy.why.disabled" : allowed ? "privacy.why.noKey" : "privacy.why.level")}
                  </p>
                )}
              </div>
            </div>
          )}
        </QueryView>
      </Card>
      <Card title={t("privacy.localTitle")}>
        <dl className="divide-y divide-line">
          {LOCAL.map((k) => (
            <div key={k} className="flex gap-6 py-2">
              <dt className="w-44 shrink-0 font-medium">{t(`privacy.local.${k}.title`)}</dt>
              <dd className="text-text2">{t(`privacy.local.${k}.body`)}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card title={t("privacy.controlTitle")}>
        <p className="mb-3 text-text2">{t("privacy.control")}</p>
        <Button onClick={() => void navigate("/settings?section=data")}>{t("privacy.manage")}</Button>
      </Card>
    </Page>
  );
}
