import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

interface Props<V extends string> {
  value: V;
  options: readonly { value: V; label: string; icon?: LucideIcon }[];
  onChange: (value: V) => void;
  label: string;
  className?: string;
}

export function Segmented<V extends string>({ value, options, onChange, label, className }: Props<V>) {
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + step + options.length) % options.length];
    if (!next) return;
    onChange(next.value);
    e.currentTarget.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("inline-flex max-w-full flex-wrap rounded-md border border-line bg-inset p-0.5", className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          data-value={o.value}
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-6 items-center gap-1.5 rounded-sm px-2.5 text-sm whitespace-nowrap transition",
            o.value === value
              ? "border border-line-strong bg-raised font-medium text-text shadow-card"
              : "border border-transparent text-text2 hover:text-text",
          )}
        >
          {o.icon && <o.icon size={13} aria-hidden />}
          {o.label}
        </button>
      ))}
    </div>
  );
}
