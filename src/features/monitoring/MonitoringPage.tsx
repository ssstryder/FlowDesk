import { Pause, Play, Radar } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { WatchEditor } from "@/components/widgets/WatchEditor";
import { watchProblem } from "@/components/widgets/watchMode";
import { useLocations } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useMonitoring } from "@/hooks/useMonitoring";
import { NamedIcon } from "@/components/ui/NamedIcon";
import { api } from "@/services/api";
import type { Location, WatchSettings } from "@/types/ipc";

export default function MonitoringPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const query = useLocations();
  const { state, paused, toggle, busy } = useMonitoring();
  return (
    <Page
      title={t("nav.monitoring")}
      width="normal"
      description={t(`monitoring.state.${state}`)}
      actions={
        <Button icon={paused ? Play : Pause} variant={paused ? "primary" : "secondary"} busy={busy} onClick={toggle}>
          {t(paused ? "monitoring.resumeAll" : "monitoring.pauseAll")}
        </Button>
      }
    >
      <Notice>{t("monitoring.onlyRunning")}</Notice>
      <QueryView query={query}>
        {(locations) =>
          locations.length === 0 ? (
            <Card>
              <EmptyState
                icon={Radar}
                title={t("locations.empty")}
                body={t("monitoring.emptyBody")}
                action={
                  <Button variant="primary" onClick={() => void navigate("/locations")}>
                    {t("locations.add")}
                  </Button>
                }
              />
            </Card>
          ) : (
            locations.map((l) => <WatchCard key={l.id} location={l} paused={paused} />)
          )
        }
      </QueryView>
      <Card title={t("monitoring.quiet")}>
        <Row label={t("monitoring.quietLabel")} hint={t("monitoring.quietHint")}>
          <Button onClick={() => void navigate("/settings?section=notifications")}>
            {t("monitoring.openNotifications")}
          </Button>
        </Row>
      </Card>
    </Page>
  );
}

function WatchCard({ location: l, paused }: { location: Location; paused: boolean }) {
  const { t } = useTranslation();
  const f = useFormat();
  const [draft, setDraft] = useState<WatchSettings | null>(null);
  const watch = draft ?? l.settings.watch;
  const save = useAction((w: WatchSettings) => api.updateLocation(l.id, { settings: { ...l.settings, watch: w } }), {
    success: t("common.saved"),
    onSuccess: () => setDraft(null),
  });
  const automatic = !["off", "manual"].includes(l.settings.watch.mode);
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <NamedIcon name={l.icon} size={15} className="text-accent-text" aria-hidden />
          {l.name}
          {automatic && !l.enabled && <Badge tone="warning">{t("locations.status.disabled")}</Badge>}
        </span>
      }
      description={
        automatic && l.nextRunAt && !paused ? t("monitoring.next", { when: f.dateTime(l.nextRunAt) }) : undefined
      }
      actions={
        draft && (
          <span className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={watchProblem(draft) !== null}
              busy={save.isPending}
              onClick={() => save.mutate(draft)}
            >
              {t("common.save")}
            </Button>
          </span>
        )
      }
    >
      <WatchEditor value={watch} onChange={setDraft} />
    </Card>
  );
}
