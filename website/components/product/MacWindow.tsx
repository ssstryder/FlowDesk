import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";

const DOTS = ["#ff5f57", "#febc2e", "#28c840"];

export const TrafficLights = ({ className, size = 12, style }: { className?: string; size?: number; style?: CSSProperties }) => (
  <span className={clsx("flex", className)} style={{ gap: size * 0.66, ...style }} aria-hidden>
    {DOTS.map((c) => (
      <span key={c} className="rounded-full" style={{ width: size, height: size, background: c, boxShadow: "inset 0 0 0 .5px rgba(0,0,0,.25)" }} />
    ))}
  </span>
);

/** Window frame for HTML demonstrations. */
export function MacWindow({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={clsx("overflow-hidden rounded-win border border-line2 bg-surface shadow-lift", className)}>
      <div className="relative flex h-11 items-center border-b border-line px-4">
        <TrafficLights />
        <span className="absolute inset-x-20 truncate text-center text-sm font-medium text-ink2">{title}</span>
      </div>
      {children}
    </div>
  );
}
