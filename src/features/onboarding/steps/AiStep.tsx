import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { KeyInput } from "@/components/widgets/KeyInput";
import { useAiStatus } from "@/hooks/queries";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/cn";

export function AiStep() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { settings, patch } = useSettings();
  const hasKey = useAiStatus().data?.hasKey ?? false;
  const [wants, setWants] = useState(settings.ai.enabled);
  const choose = (on: boolean) => {
    setWants(on);
    // Gemini is only switched on once there is a key to use.
    if (!on || hasKey) patch("ai", { enabled: on });
  };
  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label="Gemini" className="space-y-1.5">
        {([false, true] as const).map((on) => (
          <label
            key={String(on)}
            className={cn(
              "flex items-start gap-3 rounded-md border px-3 py-2.5",
              wants === on ? "border-accent/60 bg-accent/10" : "border-line hover:bg-hover",
            )}
          >
            <input
              type="radio"
              name="ai"
              className="mt-1 accent-[var(--c-accent)]"
              checked={wants === on}
              onChange={() => choose(on)}
            />
            <span>
              <span className="font-medium">{t(on ? "onboarding.ai.with" : "onboarding.ai.without")}</span>
              <span className="block text-text2">{t(on ? "onboarding.ai.withHint" : "onboarding.ai.withoutHint")}</span>
            </span>
          </label>
        ))}
      </div>
      {wants && (
        <>
          <Notice tone="warning">
            <p>{t("ai.noticeData")}</p>
            <p className="mt-1">{t("ai.noticeCost")}</p>
          </Notice>
          {hasKey && (
            <p className="flex items-center gap-1.5 text-success-text">
              <CircleCheck size={14} aria-hidden />
              {t("ai.keySaved")}
            </p>
          )}
          <KeyInput
            replace={hasKey}
            onSaved={() => {
              patch("ai", { enabled: true });
              void qc.invalidateQueries({ queryKey: ["ai"] });
            }}
          />
          <p className="text-sm text-text2">{t("ai.keyWhere")}</p>
        </>
      )}
    </div>
  );
}
