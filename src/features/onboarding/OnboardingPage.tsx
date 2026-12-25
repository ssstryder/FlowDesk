import { useEffect, useRef, useState, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/Button";
import { useSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/cn";
import { AiStep } from "./steps/AiStep";
import { AppearanceStep, LanguageStep, PermissionsStep, WelcomeStep } from "./steps/basics";
import { LocationsStep, MonitoringStep, ProtectionStep } from "./steps/locations";
import { SummaryStep } from "./steps/SummaryStep";

const STEPS: { id: string; Component: ComponentType }[] = [
  { id: "welcome", Component: WelcomeStep },
  { id: "language", Component: LanguageStep },
  { id: "appearance", Component: AppearanceStep },
  { id: "locations", Component: LocationsStep },
  { id: "permissions", Component: PermissionsStep },
  { id: "protection", Component: ProtectionStep },
  { id: "ai", Component: AiStep },
  { id: "monitoring", Component: MonitoringStep },
  { id: "summary", Component: SummaryStep },
];

/** First run. Every choice is saved as it is made and nothing here starts organising. */
export default function OnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { patch } = useSettings();
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const { id, Component } = STEPS[index]!;
  const last = index === STEPS.length - 1;
  // Moves screen readers and the keyboard to the new step.
  useEffect(() => heading.current?.focus(), [index]);
  const next = () => {
    if (!last) return setIndex(index + 1);
    patch("general", { onboardingDone: true });
    void navigate("/", { replace: true });
  };
  return (
    <div className="flex h-full">
      <aside className="app-chrome flex w-[220px] shrink-0 flex-col border-r border-line">
        <div data-tauri-drag-region className="h-[52px] shrink-0" />
        <ol aria-label={t("onboarding.steps")} className="space-y-0.5 px-3">
          {STEPS.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                disabled={i > index}
                aria-current={i === index ? "step" : undefined}
                onClick={() => setIndex(i)}
                className={cn(
                  "flex h-7 w-full items-center gap-2.5 rounded-sm px-2 text-left",
                  i === index ? "bg-active font-medium" : i < index ? "text-text2 hover:bg-hover" : "text-text3",
                )}
              >
                <span className="w-4 text-right text-sm tabular-nums">{i + 1}</span>
                {t(`onboarding.${s.id}.nav`)}
              </button>
            </li>
          ))}
        </ol>
      </aside>
      <div className="app-content flex min-w-0 flex-1 flex-col">
        <div data-tauri-drag-region className="h-[52px] shrink-0" />
        <main className="min-h-0 flex-1 overflow-auto px-12 pb-8">
          <div className="mx-auto max-w-[640px]">
            <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
              {t(`onboarding.${id}.title`)}
            </h1>
            <p className="mt-1.5 mb-6 text-text2">{t(`onboarding.${id}.body`)}</p>
            <Component />
          </div>
        </main>
        <footer className="flex items-center gap-2 border-t border-line px-6 py-3">
          <span className="text-sm text-text3 tabular-nums">
            {t("onboarding.position", { n: index + 1, total: STEPS.length })}
          </span>
          <span className="flex-1" />
          {index > 0 && <Button onClick={() => setIndex(index - 1)}>{t("common.back")}</Button>}
          <Button variant="primary" onClick={next}>
            {t(last ? "onboarding.finish" : index === 0 ? "onboarding.start" : "onboarding.next")}
          </Button>
        </footer>
      </div>
    </div>
  );
}
