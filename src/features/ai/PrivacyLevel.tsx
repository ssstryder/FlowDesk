import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Fields";
import { useFormat } from "@/hooks/useFormat";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/cn";

const LEVELS = [0, 1, 2, 3] as const;

/** Level 3 stays unavailable until the user acknowledges that full contents are sent. */
export function PrivacyLevel() {
  const { t } = useTranslation();
  const f = useFormat();
  const { settings, patch } = useSettings();
  const { privacyLevel, fullContentAcknowledged: ack, maxExcerptBytes } = settings.ai;
  return (
    <Card title={t("ai.privacy")} description={t("ai.privacyHint")}>
      <div role="radiogroup" aria-label={t("ai.privacy")} className="space-y-1.5">
        {LEVELS.map((level) => {
          const locked = level === 3 && !ack;
          const selected = privacyLevel === level;
          return (
            <label
              key={level}
              className={cn(
                "flex items-start gap-3 rounded-md border px-3 py-2.5",
                selected ? "border-accent/60 bg-accent/10" : "border-line",
                locked && "opacity-60",
              )}
            >
              <input
                type="radio"
                name="privacy"
                className="mt-1 accent-[var(--accent)]"
                checked={selected}
                disabled={locked}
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
        <Checkbox
          checked={ack}
          onChange={(v) =>
            patch("ai", { fullContentAcknowledged: v, ...(!v && privacyLevel === 3 && { privacyLevel: 2 as const }) })
          }
        >
          {t("ai.acknowledge")}
        </Checkbox>
      </div>
      <div className="mt-3">
        <Notice>{t("ai.secrets")}</Notice>
      </div>
    </Card>
  );
}
