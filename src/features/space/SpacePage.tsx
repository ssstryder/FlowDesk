import { FolderOpen, HardDrive, House, LayoutPanelLeft, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bars } from "@/components/charts/Bars";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Button } from "@/components/ui/Button";
import { Card, Stat } from "@/components/ui/Card";
import { Menu } from "@/components/ui/Menu";
import { Segmented } from "@/components/ui/Segmented";
import { Spinner } from "@/components/ui/Spinner";
import { OpenPrivacyButton } from "@/components/widgets/OpenPrivacyButton";
import { useSpace } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { useTaskControls } from "@/hooks/useTaskControls";
import { tildify } from "@/lib/paths";
import { api } from "@/services/api";
import { isActive, useTasks } from "@/stores/tasks";
import type { SpaceOverview, Task } from "@/types/ipc";
import { CleanView } from "./CleanView";
import { MapView } from "./MapView";
import { SpaceList } from "./SpaceList";
import { useSpaceSelection } from "./useSpaceSelection";

export default function SpacePage() {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useSpace();
  const task = useTasks((s) => Object.values(s.tasks).find((x) => x.kind === "space" && isActive(x)));
  const scan = useAction((target: "home" | "disk") => api.scanSpace(target));
  const pick = useAction(() => api.pickSpaceFolder());
  const busy = scan.isPending || pick.isPending || !!task;
  const data = query.data;
  return (
    <Page
      title={t("nav.space")}
      description={
        data ? t("space.when", { path: tildify(data.rootPath), when: f.relative(data.scannedAt) }) : t("space.intro")
      }
      actions={
        data && (
          <Menu
            label={t("space.scanAgain")}
            trigger={(p) => (
              <Button {...p} variant="primary" icon={RefreshCw} busy={busy}>
                {t("space.scanAgain")}
              </Button>
            )}
            items={[
              { label: t("space.home"), icon: House, onSelect: () => scan.mutate("home") },
              { label: t("space.disk"), icon: HardDrive, onSelect: () => scan.mutate("disk") },
              { label: t("space.pick"), icon: FolderOpen, onSelect: () => pick.mutate() },
            ]}
          />
        )
      }
    >
      {task && <Scanning task={task} />}
      <QueryView query={query}>
        {(s) =>
          s ? (
            <Result key={s.scanId} data={s} />
          ) : (
            !task && (
              <Card>
                <EmptyState
                  icon={LayoutPanelLeft}
                  title={t("space.never")}
                  body={t("space.neverBody")}
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button variant="primary" icon={House} busy={busy} onClick={() => scan.mutate("home")}>
                        {t("space.home")}
                      </Button>
                      <Button icon={HardDrive} disabled={busy} onClick={() => scan.mutate("disk")}>
                        {t("space.disk")}
                      </Button>
                      <Button icon={FolderOpen} disabled={busy} onClick={() => pick.mutate()}>
                        {t("space.pick")}
                      </Button>
                    </div>
                  }
                />
              </Card>
            )
          )
        }
      </QueryView>
    </Page>
  );
}

function Scanning({ task }: { task: Task }) {
  const { t } = useTranslation();
  const f = useFormat();
  const { cancel } = useTaskControls();
  return (
    <Card>
      <div className="flex items-center gap-3">
        <Spinner size={16} />
        <div className="min-w-0 flex-1" role="status">
          <p className="font-medium">{t("space.scanning")}</p>
          <p className="text-sm text-text2 tabular-nums">
            {t("space.scanned", { count: task.processed, n: f.num(task.processed) })}
          </p>
        </div>
        <Button onClick={() => cancel.mutate(task.id)}>{t("common.cancel")}</Button>
      </div>
    </Card>
  );
}

const TABS = ["map", "clean", "largest", "types"] as const;
function Result({ data: s }: { data: SpaceOverview }) {
  const { t } = useTranslation();
  const f = useFormat();
  const categories = useCategories();
  const selection = useSpaceSelection(s.scanId);
  const [tab, setTab] = useState<(typeof TABS)[number]>("map");
  return (
    <>
      <Card>
        <div className="grid grid-cols-4 gap-4">
          <Stat label={t("space.size")} value={f.bytes(s.size)} />
          <Stat label={t("space.files")} value={f.num(s.files)} />
          <Stat label={t("space.folders")} value={f.num(s.folders)} />
          <Stat label={t("space.free")} value={s.volume ? f.bytes(s.volume.available) : "–"} />
        </div>
      </Card>
      {s.unreadable > 0 && (
        <Notice
          tone="warning"
          title={t("space.unreadable", { count: s.unreadable, n: f.num(s.unreadable) })}
          action={<OpenPrivacyButton />}
        >
          {t("space.unreadableBody")}
        </Notice>
      )}
      <Segmented
        className="self-start"
        label={t("space.view")}
        value={tab}
        onChange={setTab}
        options={TABS.map((v) => ({ value: v, label: t(`space.tabs.${v}`) }))}
      />
      {tab === "map" && <MapView scanId={s.scanId} selection={selection} />}
      {tab === "clean" && <CleanView suggestions={s.suggestions} selection={selection} />}
      {tab === "largest" && (
        <Card flush className="overflow-hidden">
          <SpaceList items={s.largest} selection={selection} total={s.largest[0]?.size ?? 0} showPath />
        </Card>
      )}
      {tab === "types" && (
        <Card>
          <Bars
            bars={s.types.slice(0, 25).map((x) => ({
              id: x.extension,
              label: x.extension ? `.${x.extension}` : t("files.noExtension"),
              value: x.size,
              color: categories.color(x.group),
              text: `${f.bytes(x.size)} · ${t("common.files", { count: x.count, n: f.num(x.count) })}`,
            }))}
          />
        </Card>
      )}
      {selection.count > 0 && (
        <div
          className="sticky bottom-0 z-10 flex items-center gap-3 rounded-md border border-line bg-surface px-4 py-2.5 shadow-lg"
          role="status"
        >
          <span className="min-w-0 flex-1 font-medium tabular-nums">
            {t("space.selected", { count: selection.count, n: f.num(selection.count), size: f.bytes(selection.size) })}
          </span>
          <Button variant="ghost" onClick={selection.clear}>
            {t("space.clear")}
          </Button>
          <Button
            variant="danger"
            icon={Trash2}
            busy={selection.trash.isPending}
            onClick={() => selection.trash.mutate()}
          >
            {t("space.trash")}
          </Button>
        </div>
      )}
    </>
  );
}
