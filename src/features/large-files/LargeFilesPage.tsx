import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Page, Toolbar } from "@/components/layout/Page";
import { NumberInput } from "@/components/ui/Fields";
import { Segmented } from "@/components/ui/Segmented";
import { activeFilter, FileFilters, NO_FILTER } from "@/components/widgets/FileFilters";
import { FileTable } from "@/components/widgets/FileTable";
import { IndexButton } from "@/components/widgets/IndexButton";
import { useDebounced } from "@/hooks/useDebounced";
import { useFormat } from "@/hooks/useFormat";

const SIZES = ["100", "500", "1000", "5000"] as const;

export default function LargeFilesPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const [preset, setPreset] = useState<(typeof SIZES)[number] | "custom">("500");
  const [custom, setCustom] = useState(250);
  const [filter, setFilter] = useState(NO_FILTER);
  const debounced = useDebounced(filter);
  const megabytes = preset === "custom" ? custom : Number(preset);
  return (
    <Page fill title={t("nav.largeFiles")} description={t("largeFiles.intro")} actions={<IndexButton />}>
      <Toolbar>
        <Segmented
          label={t("largeFiles.min")}
          value={preset}
          onChange={setPreset}
          options={[
            ...SIZES.map((s) => ({ value: s, label: `> ${f.bytes(Number(s) * 1_000_000)}` })),
            { value: "custom" as const, label: t("oldFiles.days.custom") },
          ]}
        />
        {preset === "custom" && (
          <NumberInput
            value={custom}
            min={1}
            max={10_000_000}
            label={t("largeFiles.min")}
            unit="MB"
            onChange={setCustom}
          />
        )}
      </Toolbar>
      <Toolbar>
        <FileFilters value={filter} onChange={setFilter} />
      </Toolbar>
      <FileTable
        label={t("nav.largeFiles")}
        sort={{ id: "size", desc: true }}
        filter={{ ...activeFilter(debounced), minSize: megabytes * 1_000_000 }}
      />
    </Page>
  );
}
