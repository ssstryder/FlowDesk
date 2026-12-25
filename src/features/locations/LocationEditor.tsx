import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Row } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { NumberInput, Select, Switch, TextInput } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import { ExclusionEditor } from "@/components/widgets/ExclusionEditor";
import { IconPicker } from "@/components/widgets/IconPicker";
import { WatchEditor } from "@/components/widgets/WatchEditor";
import { watchProblem } from "@/components/widgets/watchMode";
import { useProfiles } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useUnsaved } from "@/hooks/useUnsaved";
import { useProfileName } from "@/hooks/useProfileName";
import { api } from "@/services/api";
import type { Location, LocationSettings } from "@/types/ipc";
import { DestinationFields } from "./DestinationFields";

const TABS = ["general", "destination", "protection", "watch"] as const;

export function LocationEditor({ location: l, onClose }: { location: Location; onClose: () => void }) {
  const { t } = useTranslation();
  const profiles = useProfiles().data ?? [];
  const profileName = useProfileName();
  const [tab, setTab] = useState<(typeof TABS)[number]>("general");
  const [name, setName] = useState(l.name);
  const [icon, setIcon] = useState(l.icon);
  const [enabled, setEnabled] = useState(l.enabled);
  const [s, setS] = useState<LocationSettings>(l.settings);
  const close = useUnsaved({ name, icon, enabled, s }, onClose);
  const set = (patch: Partial<LocationSettings>) => setS((v) => ({ ...v, ...patch }));
  const save = useAction(() => api.updateLocation(l.id, { name: name.trim(), icon, enabled, settings: s }), {
    success: t("common.saved"),
    onSuccess: onClose,
  });
  const schedule = watchProblem(s.watch);
  const incomplete =
    s.destinationMode === "central" && !s.centralDestinationId
      ? t("locations.needsDestination")
      : schedule && t(`watch.${schedule}`);
  return (
    <Dialog
      size="lg"
      title={l.name}
      onClose={close}
      footer={
        <>
          {incomplete && <span className="mr-auto text-warning-text">{incomplete}</span>}
          <Button onClick={close}>{t("common.cancel")}</Button>
          <Button
            variant="primary"
            disabled={!name.trim() || !!incomplete}
            busy={save.isPending}
            onClick={() => save.mutate()}
          >
            {t("common.save")}
          </Button>
        </>
      }
    >
      <Segmented
        className="mb-3"
        label={t("locations.sections")}
        value={tab}
        onChange={setTab}
        options={TABS.map((x) => ({ value: x, label: t(`locations.tabs.${x}`) }))}
      />
      <div className="min-h-[360px]">
        {tab === "general" && (
          <>
            <Row label={t("common.name")}>
              <TextInput value={name} onChange={setName} aria-label={t("common.name")} className="w-64" />
            </Row>
            <Row label={t("common.icon")}>
              <IconPicker value={icon} onChange={setIcon} />
            </Row>
            <Row label={t("locations.enabled")} hint={t("locations.enabledHint")}>
              <Switch checked={enabled} onChange={setEnabled} label={t("locations.enabled")} />
            </Row>
            <Row
              label={t("locations.depth")}
              hint={t(s.scanDepth === 1 ? "locations.depthLoose" : "locations.depthHint")}
            >
              <NumberInput
                value={s.scanDepth}
                min={1}
                max={20}
                label={t("locations.depth")}
                onChange={(scanDepth) => set({ scanDepth })}
              />
            </Row>
            <Row label={t("locations.notifications")}>
              <Switch
                checked={s.notifications}
                onChange={(notifications) => set({ notifications })}
                label={t("locations.notifications")}
              />
            </Row>
          </>
        )}
        {tab === "destination" && (
          <>
            <DestinationFields settings={s} onChange={set} />
            <Row label={t("settings.organization.dateGrouping")}>
              <Select
                value={s.dateGrouping ?? "inherit"}
                label={t("settings.organization.dateGrouping")}
                onChange={(v) => set({ dateGrouping: v === "inherit" ? null : v })}
                options={(["inherit", "none", "year", "month"] as const).map((v) => ({
                  value: v,
                  label: t(`dateGrouping.${v}`),
                }))}
              />
            </Row>
          </>
        )}
        {tab === "protection" && (
          <>
            <Row label={t("locations.profile")} hint={t("locations.profileHint")}>
              <Select
                value={s.profileId}
                label={t("locations.profile")}
                onChange={(profileId) => set({ profileId })}
                options={profiles.map((p) => ({ value: p.id, label: profileName(p) }))}
              />
            </Row>
            <Row label={t("locations.aiAllowed")} hint={t("locations.aiAllowedHint")}>
              <Switch
                checked={s.aiAllowed}
                onChange={(aiAllowed) => set({ aiAllowed })}
                label={t("locations.aiAllowed")}
              />
            </Row>
            <div className="border-t border-line pt-3">
              <h3 className="font-medium">{t("exclusions.title")}</h3>
              <p className="mb-2 text-sm text-text2">{t("exclusions.hint")}</p>
              <ExclusionEditor value={s.exclusions} onChange={(exclusions) => set({ exclusions })} />
            </div>
          </>
        )}
        {tab === "watch" && <WatchEditor value={s.watch} onChange={(watch) => set({ watch })} />}
      </div>
    </Dialog>
  );
}
