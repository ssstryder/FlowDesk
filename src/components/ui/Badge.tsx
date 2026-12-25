import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Tone = "neutral" | "accent" | "info" | "success" | "warning" | "error";
const TONES: Record<Tone, string> = {
  neutral: "bg-hover text-text2 border-line",
  accent: "bg-accent/12 text-accent-text border-accent/30",
  info: "bg-info/12 text-info border-info/30",
  success: "bg-success/12 text-success-text border-success/30",
  warning: "bg-warning/12 text-warning-text border-warning/30",
  error: "bg-error/12 text-error-text border-error/30",
};
export const toneText: Record<Tone, string> = {
  neutral: "text-text2",
  accent: "text-accent-text",
  info: "text-info",
  success: "text-success-text",
  warning: "text-warning-text",
  error: "text-error-text",
};

export const Badge = ({
  tone = "neutral",
  icon: Icon,
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
}) => (
  <span
    className={cn(
      "inline-flex h-5 max-w-full items-center gap-1 rounded-full border px-2 text-xs font-medium whitespace-nowrap",
      TONES[tone],
    )}
  >
    {Icon && <Icon size={11} aria-hidden className="shrink-0" />}
    <span className="truncate">{children}</span>
  </span>
);
