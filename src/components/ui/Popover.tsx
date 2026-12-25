import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

export interface PopoverTrigger {
  ref: Ref<HTMLButtonElement>;
  onClick: () => void;
  "aria-expanded": boolean;
  "aria-haspopup": "dialog" | "menu";
}

interface Props {
  trigger: (props: PopoverTrigger) => ReactNode;
  children: (close: () => void) => ReactNode;
  label: string;
  align?: "start" | "end";
  className?: string;
  role?: "dialog" | "menu";
  /** Fixed-position anchor used by context menus. */
  onOpenChange?: (open: boolean) => void;
}

export function Popover({ trigger, children, label, align = "end", className, role = "dialog", onOpenChange }: Props) {
  // State instead of a ref object: it is handed to the trigger while rendering.
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const change = useCallback(
    (next: boolean) => {
      setOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );
  const close = useCallback(() => {
    change(false);
    anchor?.focus();
  }, [anchor, change]);

  useLayoutEffect(() => {
    const a = anchor?.getBoundingClientRect();
    const p = panel.current;
    if (!open || !a || !p) return;
    const { offsetWidth: w, offsetHeight: h } = p;
    const left = align === "end" ? a.right - w : a.left;
    const fitsBelow = a.bottom + 6 + h <= window.innerHeight - 8;
    p.style.left = `${Math.max(8, Math.min(left, window.innerWidth - w - 8))}px`;
    p.style.top = `${fitsBelow ? a.bottom + 6 : Math.max(8, a.top - h - 6)}px`;
    (p.querySelector<HTMLElement>("[data-autofocus],[role=menuitem]:not([disabled])") ?? p).focus();
  }, [anchor, open, align]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panel.current?.contains(target) && !anchor?.contains(target)) change(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [anchor, open, change, close]);

  return (
    <>
      {trigger({ ref: setAnchor, onClick: () => change(!open), "aria-expanded": open, "aria-haspopup": role })}
      {open &&
        createPortal(
          <div
            ref={panel}
            role={role}
            aria-label={label}
            tabIndex={-1}
            className={cn(
              "glass-pop animate-rise fixed z-[70] max-h-[80vh] overflow-auto rounded-lg border border-line-strong shadow-pop outline-none",
              className,
            )}
          >
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}
