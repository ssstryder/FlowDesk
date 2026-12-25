import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Row } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { TextInput } from "@/components/ui/Fields";
import { ColorPicker } from "@/components/widgets/ColorPicker";
import { IconPicker } from "@/components/widgets/IconPicker";
import { useAction } from "@/hooks/useAction";
import { useUnsaved } from "@/hooks/useUnsaved";
import { useCategories } from "@/hooks/useCategories";
import { api } from "@/services/api";

export interface CategoryDraft {
  id: string | null;
  parentId: string | null;
  name: string;
  icon: string;
  color: string;
  /** Built-in category with a custom name: deleting it only restores the original name. */
  resettable?: boolean;
}

export function CategoryEditor({ draft, onClose }: { draft: CategoryDraft; onClose: () => void }) {
  const { t } = useTranslation();
  const categories = useCategories();
  const [name, setName] = useState(draft.name);
  const [icon, setIcon] = useState(draft.icon);
  const [color, setColor] = useState(draft.color);
  const close = useUnsaved({ name, icon, color }, onClose);
  const save = useAction(
    () => api.saveCategory({ id: draft.id, parentId: draft.parentId, name: name.trim(), icon, color }),
    { success: t("common.saved"), onSuccess: onClose },
  );
  const restore = useAction(() => api.deleteCategory(draft.id!), { success: t("common.saved"), onSuccess: onClose });
  return (
    <Dialog
      title={t(draft.id ? "categories.edit" : "categories.add")}
      description={draft.parentId ? t("categories.inside", { name: categories.fullName(draft.parentId) }) : undefined}
      onClose={close}
      footer={
        <>
          {draft.resettable && (
            <Button className="mr-auto" busy={restore.isPending} onClick={() => restore.mutate()}>
              {t("categories.restoreName")}
            </Button>
          )}
          <Button onClick={close}>{t("common.cancel")}</Button>
          <Button variant="primary" disabled={!name.trim()} busy={save.isPending} onClick={() => save.mutate()}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      <Row label={t("common.name")}>
        <TextInput
          data-autofocus
          value={name}
          onChange={setName}
          maxLength={60}
          aria-label={t("common.name")}
          className="w-64"
        />
      </Row>
      <Row label={t("common.color")}>
        <ColorPicker value={color} onChange={setColor} label={t("common.color")} />
      </Row>
      <Row label={t("common.icon")}>
        <IconPicker value={icon} onChange={setIcon} color={color} />
      </Row>
    </Dialog>
  );
}
