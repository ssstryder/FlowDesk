import { useQueryClient } from "@tanstack/react-query";
import { FileDown, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Row } from "@/components/ui/Card";
import { OpenPrivacyButton } from "@/components/widgets/OpenPrivacyButton";
import { useDiagnostics } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useBoot } from "@/hooks/useSettings";
import { api } from "@/services/api";
import type { Diagnostics } from "@/types/ipc";
import { DevTools } from "./DevTools";
import { LogViewer } from "./LogViewer";

export default function DiagnosticsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const query = useDiagnostics();
  const { devMode } = useBoot();
  const exportAll = useAction(() => api.exportDiagnostics(), { success: (ok) => (ok ? t("common.exported") : null) });
  const refresh = () => {
    void query.refetch();
    void qc.invalidateQueries({ queryKey: ["logs"] });
  };
  return (
    <Page
      title={t("nav.diagnostics")}
      width="normal"
      description={t("diagnostics.intro")}
      actions={
        <>
          <Button icon={RotateCw} busy={query.isFetching} onClick={refresh}>
            {t("diagnostics.refresh")}
          </Button>
          <Button icon={FileDown} busy={exportAll.isPending} onClick={() => exportAll.mutate()}>
            {t("diagnostics.export")}
          </Button>
        </>
      }
    >
      <QueryView query={query}>{(d) => <Health d={d} />}</QueryView>
      <LogViewer />
      {devMode && <DevTools />}
    </Page>
  );
}

function Health({ d }: { d: Diagnostics }) {
  const { t } = useTranslation();
  const f = useFormat();
  const checkDb = useAction(() => api.checkDatabase());
  const testAi = useAction(() => api.testAi());
  const dbOk = checkDb.data ?? d.dbOk;
  const facts: [string, ReactNode][] = [
    [t("diagnostics.app"), `${d.version} · ${d.os} · ${d.arch}`],
    [t("diagnostics.disk"), d.diskAvailable === null ? t("common.unknown") : f.bytes(d.diskAvailable)],
    [
      t("diagnostics.watcher"),
      d.watcherActive
        ? t("diagnostics.watching", { count: d.watchedLocations, n: f.num(d.watchedLocations) })
        : t("diagnostics.notWatching"),
    ],
    [t("diagnostics.tasks"), f.num(d.runningTasks)],
    [
      t("diagnostics.power"),
      d.onBattery === null ? t("common.unknown") : t(d.onBattery ? "diagnostics.battery" : "diagnostics.plugged"),
    ],
    [t("diagnostics.backup"), d.lastBackupAt ? f.dateTime(d.lastBackupAt) : t("common.never")],
  ];
  return (
    <>
      <Card title={t("diagnostics.health")}>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-2">
          {facts.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-sm text-text2">{k}</dt>
              <dd className="selectable truncate">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card title={t("diagnostics.checks")}>
        <Row
          label={t("diagnostics.db")}
          hint={t("diagnostics.dbInfo", { size: f.bytes(d.dbSize), version: d.schemaVersion, mode: d.journalMode })}
        >
          <Badge tone={dbOk ? "success" : "error"}>{t(dbOk ? "diagnostics.dbOk" : "diagnostics.dbBad")}</Badge>
          <Button busy={checkDb.isPending} onClick={() => checkDb.mutate()}>
            {t("diagnostics.check")}
          </Button>
        </Row>
        <Row label="Gemini" hint={t(`ai.state.${d.ai.state}`)}>
          {testAi.isSuccess && (
            <Badge tone="success">{t("ai.testOk", { count: testAi.data.length, n: testAi.data.length })}</Badge>
          )}
          <Button disabled={!d.ai.hasKey} busy={testAi.isPending} onClick={() => testAi.mutate()}>
            {t("ai.testAction")}
          </Button>
        </Row>
      </Card>
      <Card title={t("diagnostics.permissions")} actions={<OpenPrivacyButton />}>
        {d.locations.length === 0 ? (
          <p className="text-text2">{t("locations.empty")}</p>
        ) : (
          d.locations.map((l) => (
            <Row key={l.id} label={l.name}>
              <Badge tone={l.status === "ok" ? "success" : l.status === "denied" ? "error" : "warning"}>
                {t(`locations.status.${l.status}`)}
              </Badge>
            </Row>
          ))
        )}
      </Card>
    </>
  );
}
