import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Badge, type Tone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Row, Stat } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Fields";
import { UsageChart } from "@/components/widgets/UsageChart";
import { useAiStatus } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";
import { errorText } from "@/lib/errors";
import { api } from "@/services/api";
import type { AiStatus } from "@/types/ipc";
import { AiExclusions } from "./AiExclusions";
import { AiLimits } from "./AiLimits";
import { KeyCard } from "./KeyCard";
import { ModelCard } from "./ModelCard";
import { PrivacyLevel } from "./PrivacyLevel";

const TONE: Record<AiStatus["state"], Tone> = {
  ready: "success",
  limited: "warning",
  circuitOpen: "warning",
  error: "error",
  noKey: "neutral",
  disabled: "neutral",
};

export default function AiPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useAiStatus();
  const { settings, patch } = useSettings();
  const clear = useAction(() => api.clearAiCache(), {
    success: (n) => t("ai.cacheCleared", { count: n, n: f.num(n) }),
  });
  return (
    <Page title={t("nav.ai")} width="normal" description={t("ai.intro")}>
      <Notice tone="warning" title={t("ai.noticeTitle")}>
        <p>{t("ai.noticeData")}</p>
        <p className="mt-1">{t("ai.noticeCost")}</p>
      </Notice>
      <QueryView query={query}>
        {(s) => (
          <>
            <Card title={t("ai.status")} actions={<Badge tone={TONE[s.state]}>{t(`ai.state.${s.state}`)}</Badge>}>
              <Row label={t("ai.enable")} hint={t("ai.enableHint")}>
                <Switch
                  checked={settings.ai.enabled}
                  onChange={(enabled) => patch("ai", { enabled })}
                  label={t("ai.enable")}
                />
              </Row>
              {s.lastError && s.state !== "disabled" && <Notice tone="error">{errorText(t, s.lastError)}</Notice>}
            </Card>
            <KeyCard hasKey={s.hasKey} />
            <ModelCard hasKey={s.hasKey} />
            <PrivacyLevel />
            <Card title={t("ai.usage")} description={t("ai.usageHint")}>
              <div className="mb-3 grid grid-cols-3 gap-4">
                <Stat label={t("ai.lastMinute")} value={`${f.num(s.minute)} / ${f.num(settings.ai.perMinuteLimit)}`} />
                <Stat label={t("ai.today")} value={`${f.num(s.today)} / ${f.num(settings.ai.dailyLimit)}`} />
                <Stat label={t("ai.month")} value={`${f.num(s.month)} / ${f.num(settings.ai.monthlyLimit)}`} />
              </div>
              <UsageChart days={30} className="h-44" />
            </Card>
            <AiLimits />
            <AiExclusions />
            <Card title={t("ai.cache")}>
              <Row
                label={t("ai.cacheEntries", { count: s.cacheEntries, n: f.num(s.cacheEntries) })}
                hint={t("ai.cacheHint")}
              >
                <Button disabled={s.cacheEntries === 0} busy={clear.isPending} onClick={() => clear.mutate()}>
                  {t("ai.clearCache")}
                </Button>
              </Row>
            </Card>
          </>
        )}
      </QueryView>
    </Page>
  );
}
