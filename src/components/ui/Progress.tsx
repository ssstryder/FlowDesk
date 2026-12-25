import { cn } from "@/lib/cn";

/** Without `total` the bar is indeterminate: no invented percentage. */
export function Progress({
  value,
  total,
  label,
  paused,
}: {
  value: number;
  total: number | null;
  label: string;
  paused?: boolean;
}) {
  const known = total !== null && total > 0;
  const ratio = known ? Math.min(1, value / total) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={known ? total : undefined}
      aria-valuenow={known ? value : undefined}
      className="h-1.5 w-full overflow-hidden rounded-full bg-active"
    >
      {known ? (
        <div
          className={cn("h-full rounded-full transition-[width]", paused ? "bg-warning" : "bg-accent")}
          style={{ width: `${ratio * 100}%` }}
        />
      ) : (
        <div className={cn("h-full w-2/5 rounded-full", paused ? "bg-warning" : "animate-indeterminate bg-accent")} />
      )}
    </div>
  );
}
