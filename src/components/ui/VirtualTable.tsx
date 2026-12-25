import { useDraggable } from "@dnd-kit/core";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface Column<T> {
  id: string;
  header: string;
  /** CSS grid track that starts with its smallest width, e.g. "minmax(140px,2fr)" or "110px". */
  width: string;
  /** Hidden when the table is too narrow, highest number first. The sorted column always stays. */
  drop?: number;
  align?: "right";
  sortable?: boolean;
  /** The first click shows the highest first. Numbers, which align right, always do; text goes from A to Z. */
  descFirst?: boolean;
  render: (row: T) => ReactNode;
}
export interface Sort {
  id: string;
  desc: boolean;
}
interface Props<T> {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  sort?: Sort;
  onSort?: (sort: Sort) => void;
  onActivate?: (row: T) => void;
  /** Space bar, as in Finder. */
  onQuickLook?: (row: T) => void;
  onEndReached?: () => void;
  selectedKey?: string | number | null;
  /** Makes rows draggable inside a DndContext; null disables one row. */
  dragId?: (row: T) => string | null;
  className?: string;
}

const GAP = 12;
const PADDING = 24;
const SCROLLBAR = 10;
const minWidth = (columns: { width: string }[]) =>
  columns.reduce((sum, c) => sum + Number(/\d+/.exec(c.width)?.[0] ?? 0) + GAP, PADDING - GAP);

/** Leaves out secondary columns until the rest fits. */
function fitColumns<T>(all: Column<T>[], width: number, sortId?: string) {
  let columns = all;
  while (minWidth(columns) > width) {
    const next = columns.filter((c) => c.drop !== undefined && c.id !== sortId).sort((a, b) => b.drop! - a.drop!)[0];
    if (!next) break;
    columns = columns.filter((c) => c !== next);
  }
  return columns;
}

const useRowHeight = () => (document.documentElement.dataset.density === "compact" ? 30 : 36);

/** Virtualised, keyboard-navigable table shared by every long list. */
export function VirtualTable<T>(props: Props<T>) {
  const {
    label,
    columns: all,
    rows,
    rowKey,
    sort,
    onSort,
    onActivate,
    onQuickLook,
    onEndReached,
    selectedKey,
    dragId,
    className,
  } = props;
  const scroller = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(Infinity);
  const columns = fitColumns(all, width, sort?.id);
  const [active, setActive] = useState(0);
  const rowHeight = useRowHeight();
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => rowHeight,
    overscan: 12,
  });
  const items = virtual.getVirtualItems();
  const lastIndex = items.at(-1)?.index ?? 0;
  const template = columns.map((c) => c.width).join(" ");

  useEffect(() => {
    if (rows.length > 0 && lastIndex >= rows.length - 15) onEndReached?.();
  }, [lastIndex, rows.length, onEndReached]);

  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const measure = () => setWidth(node.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // The header has no scrollbar of its own: both scroll sideways together, also when focus moves one of them.
  const follow = (from: HTMLElement, to: HTMLElement | null) => {
    if (to && to.scrollLeft !== from.scrollLeft) to.scrollLeft = from.scrollLeft;
  };

  const move = (to: number) => {
    const next = Math.max(0, Math.min(rows.length - 1, to));
    setActive(next);
    virtual.scrollToIndex(next);
    requestAnimationFrame(() => scroller.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus());
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!(e.target as HTMLElement).matches("[data-index]")) return;
    const row = rows[active];
    if (e.key === "ArrowDown") move(active + 1);
    else if (e.key === "ArrowUp") move(active - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(rows.length - 1);
    else if (e.key === "PageDown") move(active + 12);
    else if (e.key === "PageUp") move(active - 12);
    else if (e.key === "Enter" && row && onActivate) onActivate(row);
    else if (e.key === " " && row && onQuickLook) onQuickLook(row);
    else return;
    e.preventDefault();
  };

  return (
    <div
      role="grid"
      aria-label={label}
      aria-rowcount={rows.length + 1}
      className={cn("card flex min-h-44 flex-col overflow-hidden", className)}
    >
      <div
        ref={header}
        role="presentation"
        className="shrink-0 overflow-hidden border-b border-line bg-inset"
        onScroll={(e) => follow(e.currentTarget, scroller.current)}
      >
        <div
          role="row"
          className="grid h-8 items-center gap-3 pr-[22px] pl-3 text-sm font-medium text-text2"
          style={{ gridTemplateColumns: template, minWidth: minWidth(columns) + SCROLLBAR }}
        >
          {columns.map((c) => {
            const sorted = sort?.id === c.id;
            return (
              <div
                key={c.id}
                role="columnheader"
                aria-sort={sorted ? (sort.desc ? "descending" : "ascending") : undefined}
                className={cn("min-w-0 truncate", c.align === "right" && "text-right")}
              >
                {c.sortable && onSort ? (
                  <button
                    type="button"
                    onClick={() =>
                      onSort({ id: c.id, desc: sorted ? !sort.desc : (c.descFirst ?? c.align === "right") })
                    }
                    className={cn("inline-flex items-center gap-1 rounded-sm hover:text-text", sorted && "text-text")}
                  >
                    {c.header}
                    {sorted && (sort.desc ? <ArrowDown size={11} aria-hidden /> : <ArrowUp size={11} aria-hidden />)}
                  </button>
                ) : (
                  c.header
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-x-auto overflow-y-scroll"
        onKeyDown={onKeyDown}
        onScroll={(e) => follow(e.currentTarget, header.current)}
      >
        <div
          role="presentation"
          className="relative"
          style={{ height: virtual.getTotalSize(), minWidth: minWidth(columns) }}
        >
          {items.map((v) => {
            const row = rows[v.index];
            if (row === undefined) return null;
            const key = rowKey(row);
            return (
              <TableRow
                key={key}
                index={v.index}
                top={v.start}
                height={rowHeight}
                template={template}
                focusable={v.index === Math.min(active, rows.length - 1)}
                selected={selectedKey === key}
                dragId={dragId?.(row) ?? null}
                onSelect={() => setActive(v.index)}
                onDoubleClick={() => onActivate?.(row)}
              >
                {columns.map((c) => (
                  <div
                    key={c.id}
                    role="gridcell"
                    className={cn("min-w-0 truncate", c.align === "right" && "text-right tabular-nums")}
                  >
                    {c.render(row)}
                  </div>
                ))}
              </TableRow>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface RowProps {
  index: number;
  top: number;
  height: number;
  template: string;
  focusable: boolean;
  selected: boolean;
  dragId: string | null;
  onSelect: () => void;
  onDoubleClick: () => void;
  children: ReactNode;
}
function TableRow({
  index,
  top,
  height,
  template,
  focusable,
  selected,
  dragId,
  onSelect,
  onDoubleClick,
  children,
}: RowProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: dragId ?? `static-${index}`,
    disabled: dragId === null,
  });
  return (
    <div
      ref={setNodeRef}
      role="row"
      aria-rowindex={index + 2}
      aria-selected={selected}
      data-index={index}
      tabIndex={focusable ? 0 : -1}
      onFocus={onSelect}
      onDoubleClick={onDoubleClick}
      {...listeners}
      className={cn(
        "absolute inset-x-0 grid items-center gap-3 px-3 -outline-offset-2 hover:bg-hover",
        index % 2 === 1 && "bg-hover/40",
        selected && "bg-accent/14",
        isDragging && "opacity-40",
      )}
      style={{ gridTemplateColumns: template, height, transform: `translateY(${top}px)` }}
    >
      {children}
    </div>
  );
}
