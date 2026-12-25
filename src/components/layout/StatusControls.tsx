import { Bot, Radar } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { IconButton } from "@/components/ui/Button";
import { useAiStatus } from "@/hooks/queries";
import { useMonitoring } from "@/hooks/useMonitoring";
import { cn } from "@/lib/cn";
import type { AiStatus } from "@/types/ipc";

const dot = "absolute right-1 bottom-1 size-1.5 rounded-full ring-2 ring-[var(--c-bg)]";
export const AI_DOT: Record<AiStatus["state"], string> = {
  ready: "bg-success",
  limited: "bg-warning",
  circuitOpen: "bg-warning",
  error: "bg-error",
  noKey: "bg-text3",
  disabled: "bg-text3",
};

export function MonitoringToggle() {
  const { t } = useTranslation();
  const { state, toggle, busy } = useMonitoring();
  return (
    <IconButton
      icon={Radar}
      label={`${t(`monitoring.state.${state}`)}. ${t(state === "paused" ? "monitoring.resumeAll" : "monitoring.pauseAll")}`}
      aria-pressed={state === "active"}
      disabled={busy}
      onClick={toggle}
    >
      <span className={cn(dot, state === "active" ? "bg-success" : state === "paused" ? "bg-warning" : "bg-text3")} />
    </IconButton>
  );
}

export function AiIndicator() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const state = useAiStatus().data?.state ?? "disabled";
  return (
    <IconButton icon={Bot} label={t(`ai.state.${state}`)} onClick={() => void navigate("/ai")}>
      <span className={cn(dot, AI_DOT[state])} />
    </IconButton>
  );
}
