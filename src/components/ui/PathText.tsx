import { cn } from "@/lib/cn";
import { tildify } from "@/lib/paths";

/** A path that can be selected; the start is truncated so the file name stays visible. */
export const PathText = ({ path, className }: { path: string; className?: string }) => (
  <span
    className={cn("selectable block min-w-0 truncate text-left font-mono text-sm text-text2", className)}
    title={path}
    dir="rtl"
  >
    <bdi dir="ltr">{tildify(path)}</bdi>
  </span>
);
