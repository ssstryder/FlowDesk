import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { Page, Toolbar } from "@/components/layout/Page";
import { NumberInput, Select } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import { activeFilter, FileFilters, NO_FILTER } from "@/components/widgets/FileFilters";
import { FileTable } from "@/components/widgets/FileTable";
import { IndexButton } from "@/components/widgets/IndexButton";
import { useDebounced } from "@/hooks/useDebounced";

const DAYS = ["30", "90", "180", "365", "730", "custom"] as const;

export default function OldFilesPage() {
  const { t } = useTranslation();
  const [preset, setPreset] = useState<(typeof DAYS)[number]>("365");
  const [custom, setCustom] = useState(60);
  const [dateField, setDateField] = useState<"created" | "modified" | "accessed">("modified");
  const [filter, setFilter] = useState(NO_FILTER);
  const debounced = useDebounced(filter);
  const olderThanDays = preset === "custom" ? custom : Number(preset);
  return (
    <Page fill title={t("nav.oldFiles")} description={t("oldFiles.intro")} actions={<IndexButton />}>
      <Toolbar>
        <Segmented
          label={t("oldFiles.age")}
          value={preset}
          onChange={setPreset}
          options={DAYS.map((d) => ({ value: d, label: t(`oldFiles.days.${d}`) }))}
        />
        {preset === "custom" && (
          <NumberInput
            value={custom}
            min={1}
            max={36500}
            label={t("oldFiles.age")}
            unit={t("oldFiles.unit")}
            onChange={setCustom}
          />
        )}
        <Select
          value={dateField}
          onChange={setDateField}
          label={t("oldFiles.dateField")}
          options={(["modified", "created", "accessed"] as const).map((v) => ({
            value: v,
            label: t(`oldFiles.fields.${v}`),
          }))}
        />
      </Toolbar>
      <Toolbar>
        <FileFilters value={filter} onChange={setFilter} />
      </Toolbar>
      {dateField === "accessed" && <Notice tone="warning">{t("oldFiles.accessCaveat")}</Notice>}
      <FileTable
        key={dateField}
        label={t("nav.oldFiles")}
        dateColumn={dateField}
        sort={{ id: dateField, desc: false }}
        filter={{ ...activeFilter(debounced), olderThanDays, dateField }}
      />
    </Page>
  );
}
