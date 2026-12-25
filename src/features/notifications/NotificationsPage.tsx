import { Bell, CheckCheck, Settings, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page, Toolbar } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import { NotificationRow } from "@/components/widgets/NotificationRow";
import { useNotifications } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { Notification } from "@/types/ipc";

const PAGE = 100;

export default function NotificationsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [limit, setLimit] = useState(PAGE);
  const [severity, setSeverity] = useState<"all" | Notification["severity"]>("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const query = useNotifications(limit);
  const markAll = useAction(() => api.markNotifications(null));
  const clear = useAction(() => api.clearNotifications(), { success: t("notifications.cleared") });
  const ask = async () => {
    if (
      await confirm({
        title: t("notifications.clearTitle"),
        body: t("notifications.clearBody"),
        confirmLabel: t("notifications.clear"),
        danger: true,
      })
    )
      clear.mutate();
  };
  return (
    <Page
      title={t("nav.notifications")}
      width="normal"
      actions={
        <>
          <Button icon={Settings} variant="ghost" onClick={() => void navigate("/settings?section=notifications")}>
            {t("nav.settings")}
          </Button>
          <Button
            icon={CheckCheck}
            busy={markAll.isPending}
            disabled={!query.data?.unread}
            onClick={() => markAll.mutate()}
          >
            {t("notifications.markAll")}
          </Button>
          <Button icon={Trash2} disabled={!query.data?.total} onClick={() => void ask()}>
            {t("notifications.clear")}
          </Button>
        </>
      }
    >
      <Toolbar>
        <Segmented
          label={t("notifications.severity")}
          value={severity}
          onChange={setSeverity}
          options={(["all", "info", "success", "warning", "error"] as const).map((v) => ({
            value: v,
            label: t(`notifications.severities.${v}`),
          }))}
        />
        <Checkbox checked={unreadOnly} onChange={setUnreadOnly}>
          {t("notifications.unreadOnly")}
        </Checkbox>
      </Toolbar>
      <QueryView query={query}>
        {(page) => {
          const items = page.items.filter(
            (n) => (severity === "all" || n.severity === severity) && (!unreadOnly || !n.read),
          );
          return (
            <>
              <div className="card p-1.5">
                {items.length === 0 ? (
                  <EmptyState icon={Bell} title={t(page.total ? "notifications.noMatch" : "notifications.empty")} />
                ) : (
                  items.map((n) => <NotificationRow key={n.id} item={n} />)
                )}
              </div>
              {page.total > page.items.length && (
                <div className="text-center">
                  <Button busy={query.isPlaceholderData} onClick={() => setLimit(limit + PAGE)}>
                    {t("notifications.more")}
                  </Button>
                </div>
              )}
            </>
          );
        }}
      </QueryView>
    </Page>
  );
}
