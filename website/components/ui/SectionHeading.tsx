import clsx from "clsx";
import type { ReactNode } from "react";

export function SectionHeading({
  title,
  sub,
  id,
  className,
  center,
}: {
  title: ReactNode;
  sub?: ReactNode;
  id?: string;
  className?: string;
  center?: boolean;
}) {
  return (
    <div className={clsx(center && "mx-auto text-center", className)}>
      <h2 id={id} className={clsx("h2 max-w-[18ch] whitespace-pre-line", center && "mx-auto")}>
        {title}
      </h2>
      {sub && <p className={clsx("lede mt-5 max-w-[52ch]", center && "mx-auto")}>{sub}</p>}
    </div>
  );
}
