import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useBlocker } from "react-router";
import { confirm } from "@/stores/confirm";

/** Number and tag fields mark text they have not passed on yet, for example when Escape skips their blur. */
const typing = () => document.querySelector("[role=dialog] [data-pending]") !== null;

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
  const blocker = useBlocker(useCallback(() => dirty || typing(), [dirty]));
  useEffect(() => {
    if (blocker.state === "blocked") void ask().then((ok) => (ok ? blocker.proceed() : blocker.reset()));
  }, [blocker, ask]);
  return () => {
    if (!dirty && !typing()) onClose();
    else void ask().then((ok) => ok && onClose());
  };
}
