import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/Button";
import { Row } from "@/components/ui/Card";
import { Select } from "@/components/ui/Fields";
import { CategorySelect } from "@/components/widgets/CategorySelect";
import { DestinationSelect } from "@/components/widgets/DestinationSelect";
import { SystemDestinations } from "@/components/widgets/SystemDestinations";
import type { LocationSettings } from "@/types/ipc";

const MODES: LocationSettings["destinationMode"][] = ["internal", "distributed", "central", "custom"];

export function DestinationFields({
  settings: s,
  onChange,
}: {
  settings: LocationSettings;
  onChange: (p: Partial<LocationSettings>) => void;
}) {
  const { t } = useTranslation();
  const custom = s.customDestinations;
  const setRow = (i: number, patch: Partial<(typeof custom)[number]>) =>
    onChange({ customDestinations: custom.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  return (
    <>
      <Row label={t("destination.mode")} hint={t(`destination.hints.${s.destinationMode}`)}>
        <Select
          value={s.destinationMode}
          label={t("destination.mode")}
          onChange={(destinationMode) => onChange({ destinationMode })}
          options={MODES.map((m) => ({ value: m, label: t(`destination.modes.${m}`) }))}
        />
      </Row>
      {s.destinationMode === "central" && (
        <Row label={t("destination.folder")}>
          <DestinationSelect
            value={s.centralDestinationId ?? ""}
            onChange={(id) => onChange({ centralDestinationId: id || null })}
          />
        </Row>
      )}
      {s.destinationMode === "distributed" && (
        <div className="space-y-2 border-t border-line py-3">
          <p className="text-sm text-text2">{t("destination.systemHint")}</p>
          <SystemDestinations />
        </div>
      )}
      {s.destinationMode === "custom" && (
        <div className="space-y-2 border-t border-line py-3">
          <p className="text-sm text-text2">{t("destination.customHint")}</p>
          {custom.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <CategorySelect
                value={c.categoryId}
                onChange={(categoryId) => setRow(i, { categoryId })}
                label={t("common.category")}
              />
              <span className="text-text3">→</span>
              <DestinationSelect value={c.destinationId} onChange={(destinationId) => setRow(i, { destinationId })} />
              <IconButton
                icon={X}
                label={t("common.remove")}
                onClick={() => onChange({ customDestinations: custom.filter((_, j) => j !== i) })}
              />
            </div>
          ))}
          <AddCustom
            onAdd={(destinationId) =>
              onChange({ customDestinations: [...custom, { categoryId: "documents", destinationId }] })
            }
          />
        </div>
      )}
    </>
  );
}

function AddCustom({ onAdd }: { onAdd: (id: string) => void }) {
  const { t } = useTranslation();
  return (
    <DestinationSelect
      value=""
      onChange={onAdd}
      placeholder={t("destination.addRow")}
      icon={<Plus size={14} aria-hidden />}
    />
  );
}
