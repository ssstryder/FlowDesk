import {
  Ban,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  LifeBuoy,
  LoaderCircle,
  TriangleAlert,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge, type Tone } from "@/components/ui/Badge";
import type { OpState, Session } from "@/types/ipc";

const STYLE: Record<OpState | Session["state"], [Tone, LucideIcon]> = {
  planned: ["neutral", CircleDashed],
  pending: ["neutral", CircleDashed],
  moving: ["info", LoaderCircle],
  verifying: ["info", LoaderCircle],
  running: ["info", LoaderCircle],
  completed: ["success", CircleCheck],
  partial: ["warning", TriangleAlert],
  failed: ["error", CircleAlert],
  cancelled: ["neutral", Ban],
  recoveryRequired: ["warning", LifeBuoy],
  reverted: ["neutral", Undo2],
};
export function SessionStateBadge({ state }: { state: Session["state"] }) {
  const { t } = useTranslation();
  const [tone, icon] = STYLE[state];
  return (
    <Badge tone={tone} icon={icon}>
      {t(`sessions.state.${state}`)}
    </Badge>
  );
}
export function OpStateBadge({ state }: { state: OpState }) {
  const { t } = useTranslation();
  const [tone, icon] = STYLE[state];
  return (
    <Badge tone={tone} icon={icon}>
      {t(`ops.state.${state}`)}
    </Badge>
  );
}
