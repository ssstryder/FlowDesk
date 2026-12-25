import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Row } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Switch, TextInput } from "@/components/ui/Fields";
import { CategoryPicker } from "@/components/widgets/CategoryPicker";
import { ExclusionEditor } from "@/components/widgets/ExclusionEditor";
import { useAction } from "@/hooks/useAction";
import { useUnsaved } from "@/hooks/useUnsaved";
import { api } from "@/services/api";
import type { ProtectionProfile } from "@/types/ipc";

export function ProfileEditor({ initial, onClose }: { initial: ProtectionProfile; onClose: () => void }) {
  const { t } = useTranslation();
  const [p, setP] = useState(initial);
  const close = useUnsaved(p, onClose);
  const save = useAction(() => api.saveProfile({ ...p, name: p.name.trim() }), {
    success: t("common.saved"),
    onSuccess: onClose,
  });
  return (
    <Dialog
      size="lg"
      title={t(p.id ? "profiles.edit" : "profiles.add")}
      onClose={close}
      footer={
        <>
          <Button onClick={close}>{t("common.cancel")}</Button>
          <Button variant="primary" disabled={!p.name.trim()} busy={save.isPending} onClick={() => save.mutate()}>
            {t("common.save")}
          </Button>
        </>
      }
    >
      <Row label={t("common.name")}>
        <TextInput
          data-autofocus
          value={p.name}
          onChange={(name) => setP({ ...p, name })}
          aria-label={t("common.name")}
          className="w-64"
        />
      </Row>
      <Row label={t("profiles.aiExcluded")} hint={t("profiles.aiExcludedHint")}>
        <Switch
          checked={p.aiExcluded}
          onChange={(aiExcluded) => setP({ ...p, aiExcluded })}
          label={t("profiles.aiExcluded")}
        />
      </Row>
      <div className="space-y-2 border-t border-line py-3">
        <h3 className="font-medium">{t("profiles.categories")}</h3>
        <CategoryPicker
          values={p.protectedCategories}
          label={t("profiles.categories")}
          onChange={(protectedCategories) => setP({ ...p, protectedCategories })}
        />
      </div>
      <div className="space-y-2 border-t border-line pt-3">
        <h3 className="font-medium">{t("profiles.entries")}</h3>
        <ExclusionEditor value={p.entries} onChange={(entries) => setP({ ...p, entries })} />
      </div>
    </Dialog>
  );
}
