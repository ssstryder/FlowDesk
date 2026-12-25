import { ExternalLink, Eye, Play, Power, Radar, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import logo from "@/assets/logo.png";
import { QueryView } from "@/components/feedback/states";
import { Button, IconButton } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Fields";
import { NotificationRow } from "@/components/widgets/NotificationRow";
import { TaskRow } from "@/components/widgets/TaskRow";
import { useDashboard, useLocations, useNotifications } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useMonitoring } from "@/hooks/useMonitoring";
import { NamedIcon } from "@/components/ui/NamedIcon";
import { api } from "@/services/api";
import { activeTasks, useTasks } from "@/stores/tasks";
import type { Location } from "@/types/ipc";

/** Menu bar panel, its own small window. */
export default function TrayPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const { state, paused, toggle, busy } = useMonitoring();
  const dashboard = useDashboard();
  const locations = useLocations();
  const tasks = activeTasks(useTasks((s) => s.tasks));
  const notifications = useNotifications(3);
  const show = useAction((route: string) => api.showMain(route));
  const quit = useAction(() => api.quit());
  return (
    <div className="app-content flex h-full flex-col">
      <header className="flex items-center gap-2.5 px-3.5 pt-3.5 pb-2.5">
        <img src={logo} alt="" width={26} height={26} />
        <h1 className="flex-1 font-semibold">FlowDesk</h1>
        <IconButton icon={ExternalLink} label={t("tray.open")} onClick={() => show.mutate("/")} />
      </header>
      <main className="min-h-0 flex-1 space-y-3 overflow-auto px-3 pb-3">
        <section className="card px-3 py-2.5" aria-label={t("nav.monitoring")}>
          <div className="flex items-center gap-2.5">
            <Radar size={16} className="text-text2" aria-hidden />
            <p className="flex-1 font-medium">{t(`monitoring.state.${state}`)}</p>
            <Switch checked={!paused} disabled={busy} onChange={toggle} label={t("tray.monitoring")} />
          </div>
          <QueryView compact query={dashboard}>
            {({ lastSession: last, nextRun: next }) => (
              <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
                <Fact label={t("tray.last")} value={last ? f.relative(last.startedAt) : t("common.never")} />
                <Fact label={t("tray.next")} value={next && !paused ? f.relative(next.at) : "–"} />
              </dl>
            )}
          </QueryView>
        </section>
        {tasks.length > 0 && (
          <Section title={t("tray.running")}>
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </Section>
        )}
        <Section title={t("nav.locations")}>
          <QueryView compact query={locations}>
            {(all) => {
              const favorites = all.filter((l) => l.favorite);
              return all.length ? (
                (favorites.length ? favorites : all).slice(0, 4).map((l) => <QuickLocation key={l.id} location={l} />)
              ) : (
                <Button className="my-1 w-full" onClick={() => show.mutate("/locations")}>
                  {t("locations.add")}
                </Button>
              );
            }}
          </QueryView>
        </Section>
        <Section title={t("nav.notifications")} flush>
          <QueryView compact query={notifications}>
            {({ items }) =>
              items.length ? (
                items.map((n) => <NotificationRow key={n.id} item={n} openRoute={(r) => show.mutate(r)} />)
              ) : (
                <p className="px-3 py-1.5 text-text2">{t("notifications.empty")}</p>
              )
            }
          </QueryView>
        </Section>
      </main>
      <footer className="flex items-center gap-1 border-t border-line px-2 py-2">
        <Button variant="ghost" icon={Settings} onClick={() => show.mutate("/settings")}>
          {t("nav.settings")}
        </Button>
        <span className="flex-1" />
        <Button variant="ghost" icon={Power} onClick={() => quit.mutate()}>
          {t("tray.quit")}
        </Button>
      </footer>
    </div>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0">
    <dt className="text-text2">{label}</dt>
    <dd className="truncate font-medium">{value}</dd>
  </div>
);
const Section = ({ title, children, flush }: { title: string; children: ReactNode; flush?: boolean }) => (
  <section aria-label={title}>
    <h2 className="mb-1 px-1 text-sm font-medium text-text2">{title}</h2>
    <div className={flush ? "card p-1" : "card px-3 py-1.5"}>{children}</div>
  </section>
);

function QuickLocation({ location: l }: { location: Location }) {
  const { t } = useTranslation();
  const busy = useTasks((s) => activeTasks(s.tasks).some((x) => x.locationId === l.id));
  // The simulation result is reviewed in the main window.
  const start = useAction(async (mode: "organize" | "simulate") => {
    const task = await (mode === "organize" ? api.organize(l.id) : api.simulate(l.id));
    if (mode === "simulate")
      await api.showMain(`/organize?location=${encodeURIComponent(l.id)}&task=${encodeURIComponent(task)}`);
  });
  const disabled = !l.enabled || l.status !== "ok" || busy || start.isPending;
  return (
    <div className="flex items-center gap-2 py-0.5">
      <NamedIcon name={l.icon} size={15} className="shrink-0 text-text2" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{l.name}</span>
      <IconButton
        icon={Eye}
        size={14}
        disabled={disabled}
        label={t("tray.simulateNamed", { name: l.name })}
        onClick={() => start.mutate("simulate")}
      />
      <Button
        size="sm"
        icon={Play}
        disabled={disabled}
        aria-label={t("tray.organizeNamed", { name: l.name })}
        onClick={() => start.mutate("organize")}
      >
        {t("tray.organize")}
      </Button>
    </div>
  );
}
