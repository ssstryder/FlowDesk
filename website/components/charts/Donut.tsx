import type { ReactNode } from "react";

/** Parts of one category: a single hue from strong to faint, with a surface gap between slices. */
export function Donut({ parts, color, size = 168, children }: { parts: { key: string; value: number }[]; color: string; size?: number; children?: ReactNode }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const R = 42;
  const length = 2 * Math.PI * R;
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((s, p) => s + p.value, 0) / total);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        {parts.map((p, i) => {
          const arc = Math.max(0.5, (p.value / total) * length - 1.6);
          return (
            <circle
              key={p.key}
              cx="50"
              cy="50"
              r={R}
              fill="none"
              strokeWidth="11"
              stroke={shade(color, i)}
              strokeDasharray={`${arc} ${length - arc}`}
              strokeDashoffset={-starts[i]! * length}
              className="transition-[stroke-dasharray,stroke-dashoffset] duration-700 ease-flow"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}
export const shade = (color: string, i: number) => `color-mix(in oklab, ${color} ${[100, 72, 48, 30][i] ?? 24}%, var(--surface))`;
