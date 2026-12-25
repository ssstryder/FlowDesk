import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { QueryView } from "@/components/feedback/states";
import { useAiStatus, useLocations, useProfiles } from "@/hooks/queries";
import { useProfileName } from "@/hooks/useProfileName";
import { useSettings } from "@/hooks/useSettings";
import type { Location } from "@/types/ipc";

export function SummaryStep() {
  const query = useLocations();
  return <QueryView query={query}>{(locations) => <Summary locations={locations} />}</QueryView>;
}

function Summary({ locations }: { locations: Location[] }) {
  const { t } = useTranslation();
  const { settings } = useSettings();
  const profiles = useProfiles().data;
  const nameOf = useProfileName();
  const hasKey = useAiStatus().data?.hasKey;
  const used = [...new Set(locations.map((l) => l.settings.profileId))].flatMap(
    (id) => profiles?.filter((p) => p.id === id).map(nameOf) ?? [],
  );
  const facts = [
    [t("settings.general.language"), t(`languages.${settings.general.language}`)],
    [t("settings.appearance.theme"), t(`settings.appearance.themes.${settings.appearance.theme}`)],
    [t("nav.locations"), locations.map((l) => l.name).join(", ") || t("onboarding.summary.none")],
    [t("onboarding.protection.nav"), used.join(", ") || "–"],
    ["Gemini", t(settings.ai.enabled && hasKey ? "onboarding.summary.aiOn" : "onboarding.summary.aiOff")],
    [
      t("nav.monitoring"),
      locations
        .filter((l) => !["off", "manual"].includes(l.settings.watch.mode))
        .map((l) => `${l.name}: ${t(`watch.modes.${l.settings.watch.mode}`)}`)
        .join(", ") || t("onboarding.summary.monitoringOff"),
    ],
  ] as const;
  return (
    <div className="space-y-4">
      <dl className="card divide-y divide-line px-4">
        {facts.map(([k, v]) => (
          <div key={k} className="flex gap-6 py-2.5">
            <dt className="w-36 shrink-0 text-text2">{k}</dt>
            <dd className="min-w-0 flex-1">{v}</dd>
          </div>
        ))}
      </dl>
      <Notice>{t("onboarding.summary.next")}</Notice>
    </div>
  );
}
