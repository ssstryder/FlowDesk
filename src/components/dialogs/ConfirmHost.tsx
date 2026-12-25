import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { TextInput } from "@/components/ui/Fields";
import { useConfirm } from "@/stores/confirm";

export function ConfirmHost() {
  const request = useConfirm((s) => s.request);
  return request ? <ConfirmDialog key={request.title} /> : null;
}

function ConfirmDialog() {
  const { t } = useTranslation();
  const { request, settle } = useConfirm();
  const [typed, setTyped] = useState("");
  if (!request) return null;
  const { title, body, confirmLabel, danger, info, typed: word } = request;
  const blocked = word !== undefined && typed.trim().toLowerCase() !== word.toLowerCase();
  return (
    <Dialog
      role="alertdialog"
      size="sm"
      title={title}
      onClose={() => settle(false)}
      footer={
        <>
          {!info && (
            <Button onClick={() => settle(false)} data-autofocus={word === undefined || undefined}>
              {t("common.cancel")}
            </Button>
          )}
          <Button
            data-autofocus={info || undefined}
            variant={danger ? "danger" : "primary"}
            disabled={blocked}
            onClick={() => settle(true)}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-text2">{typeof body === "string" ? <p>{body}</p> : body}</div>
      {word !== undefined && (
        <label className="mt-4 block">
          <span className="mb-1 block">{t("common.typeToConfirm", { word })}</span>
          <TextInput data-autofocus value={typed} onChange={setTyped} className="w-full" />
        </label>
      )}
    </Dialog>
  );
}
