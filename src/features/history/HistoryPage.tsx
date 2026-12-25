import { FileJson, Table2, Undo2, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { Segmented } from "@/components/ui/Segmented";
import { useSessions } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useUndo } from "@/hooks/useUndo";
import { api } from "@/services/api";
import { OperationsView } from "./OperationsView";
import { SessionDetail } from "./SessionDetail";
import { SessionsView } from "./SessionsView";

export default function HistoryPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const sessions = useSessions();
  const undo = useUndo();
  const exportHistory = useAction(api.exportHistory, { success: (ok) => (ok ? t("common.exported") : null) });
  const sessionId = params.get("session");
  const tab = params.get("tab") === "files" ? "files" : "sessions";
  const session = sessions.data?.items.find((s) => s.id === sessionId);
  return (
    <Page
      fill
      title={t("nav.history")}
      description={t("history.intro")}
      actions={
        <>
          <Menu
            label={t("history.export")}
            trigger={(p) => (
              <Button {...p} icon={Upload} busy={exportHistory.isPending}>
                {t("history.export")}
              </Button>
            )}
            items={[
              { label: "CSV", icon: Table2, onSelect: () => exportHistory.mutate("csv") },
              { label: "JSON", icon: FileJson, onSelect: () => exportHistory.mutate("json") },
            ]}
          />
          <Button
            icon={Undo2}
            busy={undo.busy}
            disabled={!sessions.data?.items.some((s) => s.undoable > 0)}
            onClick={undo.last}
          >
            {t("history.undoLast")}
          </Button>
        </>
      }
    >
      {session ? (
        <SessionDetail session={session} onBack={() => setParams({})} />
      ) : (
        <>
          <Segmented
            className="self-start"
            label={t("history.view")}
            value={tab}
            onChange={(v) => setParams({ tab: v })}
            options={[
              { value: "sessions", label: t("history.sessions") },
              { value: "files", label: t("history.files") },
            ]}
          />
          {tab === "sessions" ? <SessionsView onOpen={(id) => setParams({ session: id })} /> : <OperationsView />}
        </>
      )}
    </Page>
  );
}
