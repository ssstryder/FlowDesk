import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Button } from "@/components/ui/Button";
import { Card, Row, Stat } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { api } from "@/services/api";
import type { ImportPreview } from "@/types/ipc";

export function ImportExport() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const f = useFormat();
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const exportConfig = useAction(() => api.exportConfig(), { success: (ok) => (ok ? t("common.exported") : null) });
  const choose = useAction(() => api.previewImport(), { onSuccess: setPreview });
  const apply = useAction(api.applyImport, {
    success: t("settings.data.imported"),
    onSuccess: () => {
      setPreview(null);
      void qc.invalidateQueries();
    },
  });
  return (
    <Card title={t("settings.data.config")}>
      <Row label={t("settings.data.export")} hint={t("settings.data.exportHint")}>
        <Button busy={exportConfig.isPending} onClick={() => exportConfig.mutate()}>
          {t("rules.export")}
        </Button>
      </Row>
      <Row label={t("settings.data.import")} hint={t("settings.data.importHint")}>
        <Button busy={choose.isPending} onClick={() => choose.mutate()}>
          {t("locations.pick")}
        </Button>
      </Row>
      {preview && (
        <Dialog
          title={t("settings.data.importTitle")}
          onClose={() => setPreview(null)}
          footer={
            <>
              <Button onClick={() => setPreview(null)}>{t("common.cancel")}</Button>
              <Button variant="primary" busy={apply.isPending} onClick={() => apply.mutate(preview.token)}>
                {t("rules.import")}
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
              <Stat label={t("nav.rules")} value={f.num(preview.rules)} />
              <Stat label={t("nav.categories")} value={f.num(preview.categories)} />
              <Stat label={t("settings.data.profiles")} value={f.num(preview.profiles)} />
              <Stat label={t("nav.locations")} value={f.num(preview.locations)} />
            </div>
            <p className="text-text2">
              {t(preview.hasSettings ? "settings.data.withSettings" : "settings.data.withoutSettings")}
            </p>
            <p className="text-text2">{t("settings.data.importSafe")}</p>
            {(["newLocations", "keptLocations", "newDestinations"] as const).map(
              (k) =>
                preview[k].length > 0 && (
                  <div key={k}>
                    <p className="font-medium">{t(`settings.data.${k}`)}</p>
                    <ul className="list-disc pl-4 text-text2">
                      {preview[k].map((p) => (
                        <li key={p} className="break-all">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
            )}
            {preview.warnings.length > 0 && (
              <Notice tone="warning" title={t("settings.data.warnings")}>
                <ul className="list-disc pl-4">
                  {preview.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </Notice>
            )}
          </div>
        </Dialog>
      )}
    </Card>
  );
}
