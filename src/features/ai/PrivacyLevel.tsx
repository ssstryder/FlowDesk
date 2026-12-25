import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Card } from "@/components/ui/Card";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/cn";

const LEVELS = [0, 1, 2, 3] as const;

/** Choosing level 3 opens a native confirmation; if it is refused, the backend returns the previous level. */
export function PrivacyLevel() {
  const { t } = useTranslation();
  const f = useFormat();
  const { settings, patch } = useSettings();
  const { privacyLevel, maxExcerptBytes } = settings.ai;
  return (
    <Card title={t("ai.privacy")} description={t("ai.privacyHint")}>
      <div role="radiogroup" aria-label={t("ai.privacy")} className="space-y-1.5">
        {LEVELS.map((level) => {
          const selected = privacyLevel === level;
          return (
            <label
              key={level}
              className={cn(
                "flex items-start gap-3 rounded-md border px-3 py-2.5",
                selected ? "border-accent/60 bg-accent/10" : "border-line",
              )}
            >
              <input
                type="radio"
                name="privacy"
                className="mt-1 accent-[var(--c-accent)]"
                checked={selected}
                onChange={() => patch("ai", { privacyLevel: level })}
              />
              <span>
                <span className="font-medium">{t(`ai.levels.${level}.title`)}</span>
                <span className="block text-text2">
                  {t(`ai.levels.${level}.body`, { bytes: f.bytes(maxExcerptBytes) })}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      <div className="mt-3">
        <Notice>{t("ai.secrets")}</Notice>
      </div>
    </Card>
  );
}
