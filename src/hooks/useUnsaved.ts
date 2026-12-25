import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useBlocker } from "react-router";
import { confirm } from "@/stores/confirm";

/** Compares a form with its first values. Returns `onClose`, which asks first when something changed. */
export function useUnsaved(form: unknown, onClose: () => void) {
  const { t } = useTranslation();
  const now = JSON.stringify(form);
  const [initial] = useState(now);
  const dirty = now !== initial;
  const ask = useCallback(
    () =>
      confirm({
        title: t("common.discardTitle"),
        body: t("common.discardBody"),
        confirmLabel: t("common.discard"),
        danger: true,
      }),
    [t],
  );
  // Navigation that starts outside the window, such as a notification or the tray.
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state === "blocked") void ask().then((ok) => (ok ? blocker.proceed() : blocker.reset()));
  }, [blocker, ask]);
  return () => {
    if (!dirty) onClose();
    else void ask().then((ok) => ok && onClose());
  };
}
