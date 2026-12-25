import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, Ref } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";
import { Tooltip } from "./Tooltip";

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-accent-strong text-accent-on shadow-card border border-black/15 hover:brightness-110 active:brightness-95",
  secondary: "bg-hover text-text border border-line-strong hover:bg-active",
  ghost: "text-text2 border border-transparent hover:bg-hover hover:text-text",
  danger: "bg-error/12 text-error-text border border-error/35 hover:bg-error/20",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  busy?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = "secondary",
  size = "md",
  icon: Icon,
  busy,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm font-medium whitespace-nowrap transition select-none disabled:pointer-events-none disabled:opacity-45",
        size === "sm" ? "h-6 px-2 text-sm" : size === "lg" ? "h-9 px-4 text-md" : "h-7 px-3 text-base",
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {busy ? <Spinner size={13} /> : Icon && <Icon size={size === "lg" ? 16 : 14} aria-hidden />}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon;
  label: string;
  hint?: string;
  active?: boolean;
  size?: number;
  ref?: Ref<HTMLButtonElement>;
}

export function IconButton({
  icon: Icon,
  label,
  hint,
  active,
  size = 15,
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip text={hint ? `${label}  ${hint}` : label}>
      <button
        type="button"
        aria-label={label}
        className={cn(
          "relative inline-flex size-7 shrink-0 items-center justify-center rounded-sm text-text2 transition hover:bg-hover hover:text-text disabled:pointer-events-none disabled:opacity-40",
          active && "bg-active text-text",
          className,
        )}
        {...rest}
      >
        <Icon size={size} aria-hidden />
        {children}
      </button>
    </Tooltip>
  );
}
