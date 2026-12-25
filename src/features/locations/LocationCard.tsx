import { FolderSearch, Play, Power, Settings2, Sparkles, Star, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Button, IconButton } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { PathText } from "@/components/ui/PathText";
import { OpenPrivacyButton } from "@/components/widgets/OpenPrivacyButton";
import { LocationStatusBadge } from "@/components/widgets/LocationStatus";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useStartRun } from "@/hooks/useStartRun";
import { cn } from "@/lib/cn";
import { NamedIcon } from "@/components/ui/NamedIcon";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { Location } from "@/types/ipc";

export function LocationCard({
  location: l,
  all,
  list,
  onEdit,
}: {
  location: Location;
  all: Location[];
  list: boolean;
  onEdit: () => void;
}) {
  const { t } = useTranslation();
  const f = useFormat();
  const run = useStartRun();
  const patch = useAction((p: Parameters<typeof api.updateLocation>[1]) => api.updateLocation(l.id, p));
  const remove = useAction(() => api.removeLocation(l.id), { success: t("locations.removed", { name: l.name }) });
  const reveal = useAction(() => api.revealFile(l.path));
  const ready = l.enabled && l.status === "ok";
  const askRemove = async () => {
    if (
      await confirm({
        title: t("locations.removeTitle", { name: l.name }),
        body: t("locations.removeBody"),
        confirmLabel: t("common.remove"),
        danger: true,
      })
    )
      remove.mutate();
  };
  return (
    <article aria-label={l.name} className={cn("card flex flex-col gap-3 p-4", !l.enabled && "opacity-75")}>
      <div className="flex items-start gap-3">
        <NamedIcon name={l.icon} size={20} strokeWidth={1.7} className="mt-0.5 shrink-0 text-accent-text" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-md font-semibold">{l.name}</h2>
          <PathText path={l.path} />
        </div>
        <IconButton
          icon={Star}
          label={t(l.favorite ? "locations.unfavorite" : "locations.favorite")}
          aria-pressed={l.favorite}
          className={cn(l.favorite && "text-warning-text [&_svg]:fill-current")}
          onClick={() => patch.mutate({ favorite: !l.favorite })}
        />
        <Menu
          items={[
            { label: t("common.edit"), icon: Settings2, onSelect: onEdit },
            { label: t("common.reveal"), icon: FolderSearch, onSelect: () => reveal.mutate() },
            {
              label: t(l.enabled ? "locations.disable" : "locations.enable"),
              icon: Power,
              onSelect: () => patch.mutate({ enabled: !l.enabled }),
            },
            {
              label: t("locations.remove"),
              icon: Trash2,
              danger: true,
              separated: true,
              onSelect: () => void askRemove(),
            },
          ]}
        />
      </div>
      {l.status === "denied" && (
        <Notice tone="error" title={t("locations.deniedTitle")} action={<OpenPrivacyButton />}>
          {t("locations.deniedBody")}
        </Notice>
      )}
      {l.status === "missing" && <Notice tone="warning">{t("locations.missingBody")}</Notice>}
      {l.status === "protected" && <Notice tone="warning">{t("errors.location_protected")}</Notice>}
      {l.overlaps.length > 0 && (
        <Notice tone="warning">
          {t("locations.overlaps", {
            names: l.overlaps.map((id) => all.find((x) => x.id === id)?.name ?? id).join(", "),
          })}
        </Notice>
      )}
      <dl className={cn("grid gap-x-4 gap-y-1", list ? "grid-cols-4" : "grid-cols-2")}>
        <Fact
          label={t("locations.contents")}
          value={
            l.lastScanAt
              ? `${t("common.files", { count: l.fileCount, n: f.num(l.fileCount) })} · ${f.bytes(l.totalSize)}`
              : t("dashboard.notAnalyzed")
          }
        />
        <Fact label={t("nav.monitoring")} value={t(`watch.modes.${l.settings.watch.mode}`)} />
        <Fact
          label={t("locations.lastOrganized")}
          value={l.lastOrganizedAt ? f.relative(l.lastOrganizedAt) : t("common.never")}
        />
        <Fact label={t("locations.nextRun")} value={l.nextRunAt ? f.relative(l.nextRunAt) : "–"} />
      </dl>
      <div className="mt-auto flex items-center gap-2">
        <Button
          icon={Play}
          disabled={!ready}
          busy={run.isPending}
          onClick={() => run.mutate({ locationId: l.id, mode: "simulate" })}
        >
          {t("organize.simulate")}
        </Button>
        <Button
          icon={Sparkles}
          disabled={!ready}
          busy={run.isPending}
          onClick={() => run.mutate({ locationId: l.id, mode: "organize" })}
        >
          {t("organize.now")}
        </Button>
        <span className="ml-auto min-w-0">
          <LocationStatusBadge location={l} />
        </span>
      </div>
    </article>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0">
    <dt className="text-sm text-text3">{label}</dt>
    <dd className="truncate">{value}</dd>
  </div>
);
