import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router";
import { toneText } from "@/components/ui/Badge";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { useNotificationText } from "@/hooks/useNotificationText";
import { cn } from "@/lib/cn";
import { api } from "@/services/api";
import type { Notification } from "@/types/ipc";

export const SEVERITY_ICON = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert };

export function NotificationRow({
  item,
  onOpen,
  openRoute,
}: {
  item: Notification;
  onOpen?: () => void;
  openRoute?: (route: string) => void;
}) {
  const navigate = useNavigate();
  const f = useFormat();
  const text = useNotificationText();
  const read = useAction(api.markNotifications);
  const Icon = SEVERITY_ICON[item.severity];
  return (
    <button
      type="button"
      className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-hover"
      onClick={() => {
        if (!item.read) read.mutate([item.id]);
        if (item.route) (openRoute ?? ((r: string) => void navigate(r)))(item.route);
        onOpen?.();
      }}
    >
      <Icon size={15} className={cn("mt-0.5 shrink-0", toneText[item.severity])} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className={cn("block", !item.read && "font-semibold")}>
          {text(item)}
          {item.count > 1 && !item.params.count && (
            <span className="font-normal text-text2"> ×{f.num(item.count)}</span>
          )}
        </span>
        <span className="text-sm text-text2">{f.relative(item.createdAt)}</span>
      </span>
      {!item.read && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />}
    </button>
  );
}
