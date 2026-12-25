import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Button, IconButton } from "@/components/ui/Button";
import { Popover } from "@/components/ui/Popover";
import { NotificationRow } from "@/components/widgets/NotificationRow";
import { useNotifications } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";

export function NotificationCenter() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // Read here: a query only re-renders for the fields used while rendering, and the list below starts closed.
  const { data, error, refetch } = useNotifications();
  const markAll = useAction(() => api.markNotifications(null));
  const unread = data?.unread ?? 0;
  return (
    <Popover
      label={t("nav.notifications")}
      className="w-[360px] p-1.5"
      trigger={(p) => (
        <IconButton
          {...p}
          icon={Bell}
          label={unread ? t("notifications.unread", { count: unread, n: unread }) : t("nav.notifications")}
        >
          {unread > 0 && (
            <span className="absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent-strong px-0.5 text-[9px] font-semibold text-accent-on">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </IconButton>
      )}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-2 px-2.5 py-1.5">
            <h2 className="flex-1 font-semibold">{t("nav.notifications")}</h2>
            {unread > 0 && (
              <Button size="sm" variant="ghost" onClick={() => markAll.mutate()}>
                {t("notifications.markAll")}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => (close(), void navigate("/notifications"))}>
              {t("common.seeAll")}
            </Button>
          </div>
          <QueryView compact query={{ data, error, refetch }}>
            {({ items }) =>
              items.length === 0 ? (
                <EmptyState compact icon={Bell} title={t("notifications.empty")} />
              ) : (
                items.slice(0, 8).map((n) => <NotificationRow key={n.id} item={n} onOpen={close} />)
              )
            }
          </QueryView>
        </>
      )}
    </Popover>
  );
}
