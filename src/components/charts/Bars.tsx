export interface Bar {
  id: string;
  label: string;
  value: number;
  text: string;
  color?: string;
  onClick?: () => void;
}
/** Horizontal bars relative to the largest value. */
export function Bars({ bars }: { bars: Bar[] }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <ul className="space-y-1.5">
      {bars.map((b) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate">{b.label}</span>
              <span className="shrink-0 text-sm text-text2 tabular-nums">{b.text}</span>
            </span>
            <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-hover">
              <span
                className="block h-full min-w-0.5 rounded-full"
                style={{ width: `${(b.value / max) * 100}%`, background: b.color ?? "var(--c-accent)" }}
              />
            </span>
          </>
        );
        return (
          <li key={b.id}>
            {b.onClick ? (
              <button
                type="button"
                onClick={b.onClick}
                className="block w-full rounded-sm text-left hover:text-accent-text"
              >
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
}
