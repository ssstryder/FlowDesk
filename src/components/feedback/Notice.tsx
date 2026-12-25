import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { toneText } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";

const STYLE = {
  info: { icon: Info, box: "border-info/25 bg-info/8" },
  warning: { icon: TriangleAlert, box: "border-warning/30 bg-warning/8" },
  error: { icon: CircleAlert, box: "border-error/30 bg-error/8" },
};
export function Notice({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: keyof typeof STYLE;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  const { icon: Icon, box } = STYLE[tone];
  return (
    <div role="note" className={cn("flex items-start gap-2.5 rounded-md border px-3 py-2.5", box)}>
      <Icon size={15} className={cn("mt-0.5 shrink-0", toneText[tone])} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="max-w-[86ch] text-text2">{children}</div>}
      </div>
      {action}
    </div>
  );
}
