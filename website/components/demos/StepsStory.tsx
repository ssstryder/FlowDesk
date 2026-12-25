"use client";
import clsx from "clsx";
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface Step {
  title: string;
  text: string;
  visual: ReactNode;
}
/** The visual stays put and changes as each step is read. Scrolling itself is never touched. */
export function StepsStory({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(items.current.indexOf(e.target as HTMLLIElement));
      },
      { rootMargin: "-50% 0px -49% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-16 lg:grid-cols-[1fr_1.15fr]">
      <ol className="relative">
        <span aria-hidden className="absolute top-3 bottom-3 left-[19px] w-px bg-line2">
          <span className="block h-full w-full origin-top bg-[image:linear-gradient(#8b5cf6,#38bdf8)] transition-transform duration-700 ease-flow" style={{ transform: `scaleY(${(active + 0.5) / steps.length})` }} />
        </span>
        {steps.map((s, i) => (
          <li key={s.title} ref={(n) => void (items.current[i] = n)} className="relative pb-16 pl-16 last:pb-0 lg:flex lg:min-h-[62vh] lg:flex-col lg:justify-center lg:pb-0">
            <span
              aria-hidden
              className={clsx(
                "absolute top-0 left-0 grid size-10 place-items-center rounded-full border font-mono text-sm transition-colors duration-500 lg:top-1/2 lg:-translate-y-1/2",
                i <= active ? "border-primary bg-[#7c4deb] text-white" : "border-line2 bg-bg text-ink3",
              )}
            >
              {i + 1}
            </span>
            <div>
              <h3 className="text-[1.75rem] leading-[1.12] font-semibold tracking-[-0.035em] lg:text-[2.25rem]">{s.title}</h3>
              <p className="mt-4 max-w-[42ch] text-ink2">{s.text}</p>
            </div>
            <div className="mt-8 -ml-16 lg:hidden" aria-hidden>
              {s.visual}
            </div>
          </li>
        ))}
      </ol>
      <div className="hidden lg:block" aria-hidden>
        <div className="sticky top-[calc(50vh-250px)] grid h-[500px]">
          {steps.map((s, i) => (
            <div key={s.title} className={clsx("col-start-1 row-start-1 grid items-center transition-[opacity,translate,visibility] duration-600 ease-flow", i === active ? "visible opacity-100" : i < active ? "invisible -translate-y-8 opacity-0" : "invisible translate-y-8 opacity-0")}>
              {s.visual}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
