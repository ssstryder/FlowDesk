import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Button } from "@/components/ui/Button";
import { Row } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Switch, TextInput } from "@/components/ui/Fields";
import { CategorySelect } from "@/components/widgets/CategorySelect";
import { useExtensions } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useUnsaved } from "@/hooks/useUnsaved";
import { useCategories } from "@/hooks/useCategories";
import { api } from "@/services/api";
import type { ExtensionInfo } from "@/types/ipc";

export const newExtension = (): ExtensionInfo => ({
  extension: "",
  mime: null,
  categoryId: "documents",
  defaultCategoryId: "unknown",
  overridden: false,
  ignored: false,
  protected: false,
  localContent: true,
  aiAllowed: true,
  fileCount: 0,
  totalSize: 0,
  ruleCount: 0,
});
const FLAGS = ["ignored", "protected", "localContent", "aiAllowed"] as const;

interface Props {
  value: ExtensionInfo;
  onClose: () => void;
  /** Switches to an extension that already exists. */
  onEdit: (existing: ExtensionInfo) => void;
}
export function ExtensionEditor({ value, onClose, onEdit }: Props) {
  const { t } = useTranslation();
  const categories = useCategories();
  const [x, setX] = useState(value);
  const close = useUnsaved(x, onClose);
  const isNew = value.extension === "";
  const extension = x.extension.trim().replace(/^\./, "").toLowerCase();
  const all = useExtensions().data;
  const existing = isNew ? all?.find((e) => e.extension === extension) : undefined;
  const save = useAction(
    () =>
      api.saveExtension({
        extension,
        categoryId: x.categoryId,
        ignored: x.ignored,
        protected: x.protected,
        localContent: x.localContent,
        aiAllowed: x.aiAllowed,
      }),
    { success: t("common.saved"), onSuccess: onClose },
  );
  const reset = useAction(() => api.resetExtension(value.extension), {
    success: t("extensions.resetOne"),
    onSuccess: onClose,
  });
  return (
    <Dialog
      title={isNew ? t("extensions.add") : `.${value.extension}`}
      description={value.mime ?? undefined}
      onClose={close}
      footer={
        <>
          {value.overridden && (
            <Button className="mr-auto" busy={reset.isPending} onClick={() => reset.mutate()}>
              {t("extensions.useDefault")}
            </Button>
          )}
          <Button onClick={close}>{t("common.cancel")}</Button>
          <Button
            variant="primary"
            disabled={!extension || !x.categoryId || !!existing}
            busy={save.isPending}
            onClick={() => save.mutate()}
          >
            {t("common.save")}
          </Button>
        </>
      }
    >
      {isNew && (
        <Row label={t("files.extension")}>
          <TextInput
            data-autofocus
            value={x.extension}
            onChange={(v) => setX({ ...x, extension: v })}
            aria-label={t("files.extension")}
            placeholder="xyz"
            className="w-48"
          />
        </Row>
      )}
      {existing && (
        <Notice
          tone="warning"
          title={t("extensions.exists", { ext: extension })}
          action={<Button onClick={() => onEdit(existing)}>{t("extensions.editNamed", { ext: extension })}</Button>}
        />
      )}
      <Row
        label={t("common.category")}
        hint={isNew ? undefined : t("extensions.default", { name: categories.fullName(value.defaultCategoryId) })}
      >
        <CategorySelect
          value={x.categoryId}
          onChange={(categoryId) => setX({ ...x, categoryId })}
          label={t("common.category")}
        />
      </Row>
      {FLAGS.map((k) => (
        <Row key={k} label={t(`extensions.flags.${k}`)} hint={t(`extensions.flagHints.${k}`)}>
          <Switch checked={x[k]} onChange={(v) => setX({ ...x, [k]: v })} label={t(`extensions.flags.${k}`)} />
        </Row>
      ))}
    </Dialog>
  );
}
