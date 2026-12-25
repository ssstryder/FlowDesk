import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface Props {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  flush?: boolean;
}
export const Card = ({ title, description, actions, children, className, flush }: Props) => (
  <section className={cn("card min-w-0", className)}>
    {(title || actions) && (
      <header className="flex items-center gap-3 px-4 pt-3 pb-2">
        <div className="min-w-0 flex-1">
          {title && <h2 className="font-semibold">{title}</h2>}
          {description && <p className="text-sm text-text2">{description}</p>}
        </div>
        {actions}
      </header>
    )}
    <div className={flush ? undefined : cn("px-4 pb-4", !title && !actions && "pt-4")}>{children}</div>
  </section>
);

/** One labelled setting: text on the left, control on the right. */
export const Row = ({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children?: ReactNode }) => (
  <div className="flex min-h-11 items-center gap-6 border-t border-line py-2 first:border-t-0 last:-mb-2">
    <div className="min-w-0 flex-1">
      <div>{label}</div>
      {hint && <div className="mt-0.5 max-w-[62ch] text-sm text-text2">{hint}</div>}
    </div>
    <div className="flex max-w-[60%] shrink-0 items-center justify-end gap-2">{children}</div>
  </div>
);

export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) => (
  <div className="min-w-0">
    <div className="truncate text-sm text-text2">{label}</div>
    <div className="truncate text-xl font-semibold tracking-tight tabular-nums">{value}</div>
    {hint && <div className="text-sm text-text3">{hint}</div>}
  </div>
);
