import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl";
  role?: "dialog" | "alertdialog";
}
const WIDTH = { sm: "w-[420px]", md: "w-[560px]", lg: "w-[720px]", xl: "w-[900px]" };

export function Dialog(props: Props) {
  return createPortal(<DialogPanel {...props} />, document.body);
}

function DialogPanel({ title, onClose, children, footer, description, size = "md", role = "dialog" }: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-8"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      // React bubbles through portals, so a nested dialog must not close its parent.
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        ref={ref}
        role={role}
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          "glass-pop animate-rise flex max-h-full max-w-full flex-col overflow-hidden rounded-xl border border-line-strong shadow-pop outline-none",
          WIDTH[size],
        )}
      >
        <header className="flex items-start gap-3 px-5 pt-4 pb-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-text2">{description}</p>}
          </div>
          <IconButton icon={X} label={t("common.close")} onClick={onClose} className="-mr-1.5" />
        </header>
        <div className="min-h-0 flex-1 overflow-auto px-5 pb-5">{children}</div>
        {footer && (
          <footer className="flex items-center justify-end gap-2 border-t border-line bg-inset px-5 py-3">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
