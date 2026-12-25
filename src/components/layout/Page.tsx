import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface Props {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** Fills the window height so a virtual table can scroll inside. */
  fill?: boolean;
  width?: "normal" | "wide";
}
export const Page = ({ title, description, actions, children, fill, width = "wide" }: Props) => (
  <div className={cn("h-full", fill ? "flex flex-col overflow-x-hidden overflow-y-auto" : "overflow-auto")}>
    <div
      className={cn(
        "mx-auto w-full px-6 pt-5 pb-6",
        width === "normal" ? "max-w-[860px]" : "max-w-[1480px]",
        fill && "flex min-h-0 flex-1 flex-col",
      )}
    >
      <header className="mb-4 flex shrink-0 flex-wrap items-start gap-x-6 gap-y-3">
        <div className="min-w-60 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-0.5 max-w-[80ch] text-text2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={cn(fill ? "flex min-h-0 flex-1 flex-col gap-3" : "space-y-4")}>{children}</div>
    </div>
  </div>
);
/** Filters above a table. */
export const Toolbar = ({ children }: { children: ReactNode }) => (
  <div className="flex shrink-0 flex-wrap items-center gap-2">{children}</div>
);
