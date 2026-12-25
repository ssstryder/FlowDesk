import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const DELAY = 450;

/** Shown on hover and keyboard focus, dismissed with Esc. The child keeps its own accessible name. */
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const id = useId();
  const [at, setAt] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (host: HTMLElement, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const target = host.firstElementChild;
      if (!target) return;
      const r = target.getBoundingClientRect();
      const below = r.top < 60;
      if (target.getAttribute("aria-label") !== text) target.setAttribute("aria-describedby", id);
      setAt({
        x: Math.min(window.innerWidth - 90, Math.max(90, r.left + r.width / 2)),
        y: below ? r.bottom + 6 : r.top - 6,
        below,
      });
    }, delay);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setAt(null);
  };

  return (
    <span
      className="contents"
      onMouseOver={(e) => show(e.currentTarget, DELAY)}
      onMouseLeave={hide}
      onMouseDown={hide}
      onFocus={(e) => e.target.matches(":focus-visible") && show(e.currentTarget, 100)}
      onBlur={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
    >
      {children}
      {at &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            className="glass-pop pointer-events-none fixed z-[100] max-w-72 rounded-sm border border-line-strong px-2 py-1 text-sm text-text shadow-pop"
            style={{ left: at.x, top: at.y, transform: `translate(-50%, ${at.below ? "0" : "-100%"})` }}
          >
            {text}
          </span>,
          document.body,
        )}
    </span>
  );
}
