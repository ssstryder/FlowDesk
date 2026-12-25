import { Archive, PackageOpen } from "lucide-react";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/feedback/states";
import { Page, Toolbar } from "@/components/layout/Page";
import { activeFilter, FileFilters, NO_FILTER } from "@/components/widgets/FileFilters";
import { FileTable } from "@/components/widgets/FileTable";
import { IndexButton } from "@/components/widgets/IndexButton";
import { useDebounced } from "@/hooks/useDebounced";
import type { FileEntry } from "@/types/ipc";
import { ArchiveDialog } from "./ArchiveDialog";

export default function ArchivesPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState(NO_FILTER);
  const [open, setOpen] = useState<FileEntry | null>(null);
  const debounced = useDebounced(filter);
  const menu = useCallback(
    (x: FileEntry) => [{ label: t("archives.inspect"), icon: PackageOpen, onSelect: () => setOpen(x) }],
    [t],
  );
  return (
    <Page fill title={t("nav.archives")} description={t("archives.intro")} actions={<IndexButton />}>
      <Toolbar>
        <FileFilters value={filter} onChange={setFilter} />
      </Toolbar>
      <FileTable
        label={t("nav.archives")}
        sort={{ id: "size", desc: true }}
        filter={{ ...activeFilter(debounced), kind: "archive" }}
        extraMenu={menu}
        onActivate={setOpen}
        empty={<EmptyState icon={Archive} title={t("archives.empty")} body={t("files.emptyBody")} />}
      />
      {open && <ArchiveDialog file={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
