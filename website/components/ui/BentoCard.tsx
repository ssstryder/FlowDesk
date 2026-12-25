import clsx from "clsx";
import type { ReactNode } from "react";

/** The demonstration is decorative: the title and text always say everything the card has to say. */
export function BentoCard({ title, text, children, className, wide }: { title: string; text: string; children: ReactNode; className?: string; wide?: boolean }) {
  return (
    <article className={clsx("group panel relative flex flex-col overflow-hidden transition-colors duration-300 hover:border-line2", className)}>
      <div aria-hidden className={clsx("relative min-h-0 flex-1", wide ? "min-h-64" : "min-h-44")}>
        {children}
      </div>
      <div className="p-6 pt-4">
        <h3 className="h3">{title}</h3>
        <p className="mt-1 text-[0.9688rem] leading-normal text-ink2">{text}</p>
      </div>
    </article>
  );
}
