"use client";
import clsx from "clsx";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export interface ShowcaseView {
  id: string;
  name: string;
  text: string;
  shot: ReactNode;
}
/** Standard tabs: arrows, Home and End move between views. Panels stay mounted once seen, so switching never flashes. */
export function ShowcaseTabs({ label, views }: { label: string; views: ShowcaseView[] }) {
  const [current, setCurrent] = useState(0);
  const [seen, setSeen] = useState(() => new Set([0]));
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const select = (i: number) => {
    setCurrent(i);
    setSeen((s) => new Set(s).add(i));
  };
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: views.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + views.length) % views.length;
    select(i);
    tabs.current[i]?.focus();
  };
  return (
    <div>
      <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <div role="tablist" aria-label={label} className="mx-auto flex w-max gap-1 border-b border-line">
          {views.map((v, i) => (
            <button
              key={v.id}
              ref={(n) => void (tabs.current[i] = n)}
              id={`tab-${v.id}`}
              type="button"
              role="tab"
              aria-selected={i === current}
              aria-controls={`view-${v.id}`}
              tabIndex={i === current ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={onKey}
              className={clsx(
                "relative min-h-12 px-4 font-medium tracking-[-0.01em] transition-colors after:absolute after:inset-x-4 after:-bottom-px after:h-0.5 after:rounded-full after:bg-primary after:transition-transform after:duration-300",
                i === current ? "text-ink" : "text-ink2 after:scale-x-0 hover:text-ink",
              )}
            >
              {v.name}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)]">
        {views.map((v, i) => (
          <div
            key={v.id}
            id={`view-${v.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${v.id}`}
            inert={i !== current}
            className={clsx(
              "col-start-1 row-start-1 transition-[opacity,scale,visibility] duration-500 ease-flow",
              i === current ? "visible scale-100 opacity-100" : "invisible scale-[0.985] opacity-0",
            )}
          >
            <p className="mx-auto mb-7 min-h-[4.8em] max-w-[62ch] text-center text-ink2 sm:min-h-[3.2em]">{v.text}</p>
            {seen.has(i) ? v.shot : <div className="aspect-[2480/1600]" />}
          </div>
        ))}
      </div>
    </div>
  );
}
