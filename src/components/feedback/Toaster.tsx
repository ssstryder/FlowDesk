import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { toneText } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useToasts } from "@/stores/toast";

const ICON = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert };

export function Toaster() {
  const { t } = useTranslation();
  const { toasts, dismiss } = useToasts();
  return (
    <div
      role="region"
      aria-label={t("common.messages")}
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-[90] flex w-[340px] max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      <AnimatePresence>
        {toasts.map((x) => {
          const Icon = ICON[x.tone];
          return (
            <motion.div
              key={x.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.18 }}
              role={x.tone === "error" ? "alert" : undefined}
              className="glass-pop pointer-events-auto flex items-start gap-2 rounded-lg border border-line-strong py-2 pr-1.5 pl-3 shadow-pop"
            >
              <Icon size={15} className={cn("mt-1.5 shrink-0", toneText[x.tone])} aria-hidden />
              <p className="selectable min-w-0 flex-1 py-1 break-words">{x.text}</p>
              {x.action && (
                <Button size="sm" variant="ghost" className="mt-0.5" onClick={() => (x.action?.run(), dismiss(x.id))}>
                  {x.action.label}
                </Button>
              )}
              <IconButton icon={X} size={13} label={t("common.dismiss")} onClick={() => dismiss(x.id)} />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
