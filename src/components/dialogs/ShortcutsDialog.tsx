import { useTranslation } from "react-i18next";
import { Dialog } from "@/components/ui/Dialog";
import { SHORTCUTS } from "@/lib/shortcuts";

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog title={t("shortcuts.title")} onClose={onClose} size="sm">
      <dl className="divide-y divide-line">
        {SHORTCUTS.map((s) => (
          <div key={s.id} className="flex items-center justify-between py-1.5">
            <dt>{t(`shortcuts.${s.id}`)}</dt>
            <dd>
              <kbd className="rounded-sm border border-line-strong bg-inset px-1.5 py-0.5 font-sans text-sm text-text2">
                {s.keys}
              </kbd>
            </dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
