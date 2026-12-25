import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { treemap } from "@/lib/treemap";

export interface TreemapItem {
  id: string;
  label: string;
  value: number;
  text: string;
  color: string;
  onClick?: () => void;
}
export function Treemap({ items, label, className }: { items: TreemapItem[]; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(2.4);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry?.contentRect ?? { width: 0, height: 0 };
      if (width && height) setAspect(width / height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const rects = useMemo(() => treemap(items, (i) => i.value, aspect), [items, aspect]);
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={`relative overflow-hidden rounded-md ${className ?? "h-64"}`}
    >
      {rects.map(({ item, x, y, w, h }) => (
        <button
          key={item.id}
          type="button"
          disabled={!item.onClick}
          onClick={item.onClick}
          title={`${item.label} · ${item.text}`}
          aria-label={`${item.label}, ${item.text}`}
          className="absolute overflow-hidden p-px text-left focus-visible:z-10"
          style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
        >
          <span
            className="block h-full w-full rounded-[4px] border border-line px-2 py-1.5 transition hover:brightness-125"
            style={{ background: `color-mix(in srgb, ${item.color} 30%, var(--c-surface))` }}
          >
            {w > 9 && h > 13 && (
              <>
                <span className="block truncate font-medium">{item.label}</span>
                {h > 22 && <span className="block truncate text-sm text-text2 tabular-nums">{item.text}</span>}
              </>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
