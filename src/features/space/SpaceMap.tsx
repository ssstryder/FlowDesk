import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { layoutSpace } from "@/lib/spaceMap";
import type { SpaceTile } from "@/types/ipc";

/** The list beside it offers the same data to the keyboard and to screen readers. */
export function SpaceMap({ tiles, root, onOpen }: { tiles: SpaceTile[]; root: number; onOpen: (id: number) => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const categories = useCategories();
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 720, height: 440 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry?.contentRect ?? { width: 0, height: 0 };
      if (width && height) setSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const placed = useMemo(() => layoutSpace(tiles, size.width, size.height, root), [tiles, size, root]);
  const onClick = (e: React.MouseEvent) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>("[data-target]")?.dataset.target;
    if (id !== undefined && Number(id) !== root) onOpen(Number(id));
  };
  return (
    <div
      ref={ref}
      role="img"
      aria-label={t("space.map")}
      onClick={onClick}
      className="relative h-[27.5rem] overflow-hidden rounded-md border border-line bg-inset"
    >
      {placed.map((p) => {
        const name = p.tile.kind === "rest" ? t("space.rest") : p.tile.name;
        const color = p.tile.kind === "folder" ? "var(--cat-8)" : categories.color(p.tile.group);
        return (
          <div
            key={p.key}
            data-target={p.target}
            title={`${name}\n${f.bytes(p.tile.size)}`}
            className={`absolute overflow-hidden rounded-[3px] border border-line text-xs leading-[14px] ${p.target === root ? "" : "cursor-pointer hover:brightness-125"}`}
            style={{
              left: p.x,
              top: p.y,
              width: Math.max(p.w - 1, 1),
              height: Math.max(p.h - 1, 1),
              background: `color-mix(in srgb, ${color} ${p.header ? 10 + p.depth * 4 : 38}%, var(--c-surface))`,
            }}
          >
            {p.w > 44 && p.h > 15 && (
              <span className="block truncate px-1">
                {name}
                {(p.header ? p.w > 110 : p.w > 90 && p.h < 32) && (
                  <span className="ml-1.5 text-text2 tabular-nums">{f.bytes(p.tile.size)}</span>
                )}
              </span>
            )}
            {!p.header && p.w > 44 && p.h >= 32 && (
              <span className="block truncate px-1 text-text2 tabular-nums">{f.bytes(p.tile.size)}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
