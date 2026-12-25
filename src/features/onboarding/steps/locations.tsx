import { useState } from "react";
import { useTranslation } from "react-i18next";
import { QueryView } from "@/components/feedback/states";
import { Notice } from "@/components/feedback/Notice";
import { Row } from "@/components/ui/Card";
import { Select } from "@/components/ui/Fields";
import { PathText } from "@/components/ui/PathText";
import { StandardLocations } from "@/components/widgets/StandardLocations";
import { WATCH_MODES, withMode } from "@/components/widgets/watchMode";
import { useLocations, useProfiles } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useProfileName } from "@/hooks/useProfileName";
import { cn } from "@/lib/cn";
import { api } from "@/services/api";
import type { Location, LocationSettings, ProtectionProfile } from "@/types/ipc";

export function LocationsStep() {
  const { t } = useTranslation();
  const custom = (useLocations().data ?? []).filter((l) => l.kind === "custom");
  return (
    <div className="space-y-4">
      <StandardLocations />
      {custom.length > 0 && (
        <ul className="divide-y divide-line rounded-md border border-line">
          {custom.map((l) => (
            <li key={l.id} className="px-3 py-2">
              <p className="font-medium">{l.name}</p>
              <PathText path={l.path} />
            </li>
          ))}
        </ul>
      )}
      <Notice>{t("onboarding.nothingMoves")}</Notice>
    </div>
  );
}

const saveSettings = (l: Location, patch: Partial<LocationSettings>) =>
  api.updateLocation(l.id, { settings: { ...l.settings, ...patch } });

export function ProtectionStep() {
  const profiles = useProfiles();
  const locations = useLocations();
  return (
    <QueryView query={profiles}>
      {(p) => <QueryView query={locations}>{(l) => <Protection profiles={p} locations={l} />}</QueryView>}
    </QueryView>
  );
}

function Protection({ profiles, locations }: { profiles: ProtectionProfile[]; locations: Location[] }) {
  const { t } = useTranslation();
  const nameOf = useProfileName();
  const [picked, setPicked] = useState<string | null>(null);
  const current = picked ?? locations[0]?.settings.profileId ?? "default";
  const apply = useAction((profileId: string) => Promise.all(locations.map((l) => saveSettings(l, { profileId }))));
  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label={t("onboarding.protection.title")} className="space-y-1.5">
        {profiles.map((p) => (
          <label
            key={p.id}
            className={cn(
              "flex items-start gap-3 rounded-md border px-3 py-2.5",
              p.id === current ? "border-accent/60 bg-accent/10" : "border-line hover:bg-hover",
            )}
          >
            <input
              type="radio"
              name="profile"
              className="mt-1 accent-[var(--c-accent)]"
              checked={p.id === current}
              disabled={apply.isPending}
              onChange={() => {
                setPicked(p.id);
                apply.mutate(p.id, { onError: () => setPicked(null) });
              }}
            />
            <span>
              <span className="font-medium">{nameOf(p)}</span>
              {p.builtin && (
                <span className="block text-text2">{t(`onboarding.profiles.${p.id}`, { defaultValue: "" })}</span>
              )}
            </span>
          </label>
        ))}
      </div>
      <p className="text-text2">
        {locations.length
          ? t("onboarding.protection.applies", { names: locations.map((l) => l.name).join(", ") })
          : t("onboarding.noLocations")}
      </p>
    </div>
  );
}

export function MonitoringStep() {
  const { t } = useTranslation();
  const query = useLocations();
  const save = useAction(({ location: l, mode }: { location: Location; mode: LocationSettings["watch"]["mode"] }) =>
    saveSettings(l, { watch: withMode(l.settings.watch, mode) }),
  );
  return (
    <div className="space-y-4">
      <QueryView query={query}>
        {(locations) =>
          locations.length ? (
            <div className="card px-4">
              {locations.map((l) => (
                <Row key={l.id} label={l.name} hint={t(`watch.hints.${l.settings.watch.mode}`)}>
                  <Select
                    value={l.settings.watch.mode}
                    disabled={save.isPending}
                    label={t("onboarding.monitoring.modeFor", { name: l.name })}
                    onChange={(mode) => save.mutate({ location: l, mode })}
                    options={WATCH_MODES.map((m) => ({ value: m, label: t(`watch.modes.${m}`) }))}
                  />
                </Row>
              ))}
            </div>
          ) : (
            <p className="text-text2">{t("onboarding.noLocations")}</p>
          )
        }
      </QueryView>
      <Notice>{t("monitoring.onlyRunning")}</Notice>
    </div>
  );
}
