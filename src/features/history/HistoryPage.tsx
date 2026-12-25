import { FileJson, Table2, Undo2, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { ErrorState, LoadingState, LoadMoreError } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { Segmented } from "@/components/ui/Segmented";
import { useSession } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useUndo } from "@/hooks/useUndo";
import { api } from "@/services/api";
import { OperationsView } from "./OperationsView";
import { SessionDetail } from "./SessionDetail";
import { SessionsView } from "./SessionsView";

export default function HistoryPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const undo = useUndo();
  const exportHistory = useAction(api.exportHistory, { success: (ok) => (ok ? t("common.exported") : null) });
  const sessionId = params.get("session");
  const tab = params.get("tab") === "files" ? "files" : "sessions";
  const { session, searching, list } = useSession(sessionId);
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
            disabled={!list.items?.some((s) => s.undoable > 0) && !list.hasMore}
            onClick={undo.last}
          >
            {t("history.undoLast")}
          </Button>
        </>
      }
    >
      {session ? (
        <SessionDetail session={session} onBack={() => setParams({})} />
      ) : searching ? (
        list.error && !list.items ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : list.moreError ? (
          <LoadMoreError list={list} />
        ) : (
          <LoadingState />
        )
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
