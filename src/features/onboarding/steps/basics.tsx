import { FolderTree, ShieldCheck, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import logo from "@/assets/logo.png";
import { Notice } from "@/components/feedback/Notice";
import { QueryView } from "@/components/feedback/states";
import { AppearanceBasics } from "@/components/widgets/AppearanceBasics";
import { LocationStatusBadge } from "@/components/widgets/LocationStatus";
import { OpenPrivacyButton } from "@/components/widgets/OpenPrivacyButton";
import { useLocations } from "@/hooks/queries";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/cn";

const POINTS = [
  ["organize", FolderTree],
  ["protect", ShieldCheck],
  ["undo", Undo2],
] as const;

export function WelcomeStep() {
  const { t } = useTranslation();
  return (
    <div className="flex items-start gap-8">
      <img src={logo} alt="" width={96} height={96} />
      <ul className="space-y-4">
        {POINTS.map(([id, Icon]) => (
          <li key={id} className="flex gap-3">
            <Icon size={18} className="mt-0.5 shrink-0 text-accent-text" aria-hidden />
            <div>
              <p className="font-medium">{t(`onboarding.points.${id}.title`)}</p>
              <p className="text-text2">{t(`onboarding.points.${id}.body`)}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LanguageStep() {
  const { t } = useTranslation();
  const { settings, patch } = useSettings();
  return (
    <div role="radiogroup" aria-label={t("settings.general.language")} className="space-y-1.5">
      {(["auto", "pt-PT", "en"] as const).map((v) => {
        const selected = settings.general.language === v;
        return (
          <label
            key={v}
            className={cn(
              "flex items-center gap-3 rounded-md border px-3 py-2.5",
              selected ? "border-accent/60 bg-accent/10" : "border-line hover:bg-hover",
            )}
          >
            <input
              type="radio"
              name="language"
              className="accent-[var(--c-accent)]"
              checked={selected}
              onChange={() => patch("general", { language: v })}
            />
            {t(`languages.${v}`)}
          </label>
        );
      })}
    </div>
  );
}

export const AppearanceStep = () => (
  <div className="card px-4 py-1">
    <AppearanceBasics />
  </div>
);

export function PermissionsStep() {
  const { t } = useTranslation();
  const query = useLocations();
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-2 pl-5 text-text2">
        {(["ask", "allow", "later"] as const).map((k) => (
          <li key={k}>{t(`onboarding.permissions.${k}`)}</li>
        ))}
      </ol>
      <QueryView query={query}>
        {(locations) => (
          <>
            {locations.length > 0 && (
              <ul className="card divide-y divide-line px-4">
                {locations.map((l) => (
                  <li key={l.id} className="flex items-center justify-between py-2.5">
                    {l.name}
                    <LocationStatusBadge location={l} />
                  </li>
                ))}
              </ul>
            )}
            {locations.some((l) => l.status === "denied") && (
              <Notice tone="warning">{t("locations.deniedBody")}</Notice>
            )}
          </>
        )}
      </QueryView>
      <OpenPrivacyButton />
    </div>
  );
}
