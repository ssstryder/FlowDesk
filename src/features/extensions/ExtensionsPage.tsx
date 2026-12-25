import { FileType2, FolderTree, Pencil, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page, Toolbar } from "@/components/layout/Page";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Fields";
import { VirtualTable, type Column, type Sort } from "@/components/ui/VirtualTable";
import { CategoryLabel } from "@/components/widgets/CategoryLabel";
import { CategorySelect } from "@/components/widgets/CategorySelect";
import { SearchInput } from "@/components/widgets/FileFilters";
import { useExtensions } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { ExtensionInfo } from "@/types/ipc";
import { ExtensionEditor, newExtension } from "./ExtensionEditor";

export default function ExtensionsPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const navigate = useNavigate();
  const query = useExtensions();
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [present, setPresent] = useState(false);
  const [changed, setChanged] = useState(false);
  const [sort, setSort] = useState<Sort>({ id: "files", desc: true });
  const [editing, setEditing] = useState<ExtensionInfo | null>(null);
  const resetAll = useAction(() => api.resetExtension(null), { success: t("extensions.resetDone") });
  const ask = async () => {
    if (
      await confirm({
        title: t("extensions.resetTitle"),
        body: t("extensions.resetBody"),
        confirmLabel: t("extensions.resetAll"),
        danger: true,
      })
    )
      resetAll.mutate();
  };
  const needle = text.trim().replace(/^\./, "").toLowerCase();
  const value = (x: ExtensionInfo) => (sort.id === "files" ? x.fileCount : sort.id === "size" ? x.totalSize : 0);
  const rows = (query.data ?? [])
    .filter(
      (x) =>
        (!needle || x.extension.includes(needle)) &&
        (!category || x.categoryId === category || x.categoryId.startsWith(`${category}.`)) &&
        (!present || x.fileCount > 0) &&
        (!changed || x.overridden),
    )
    .sort(
      (a, b) =>
        (sort.id === "extension"
          ? a.extension.localeCompare(b.extension)
          : value(a) - value(b) || b.extension.localeCompare(a.extension)) * (sort.desc ? -1 : 1),
    );
  const columns: Column<ExtensionInfo>[] = [
    {
      id: "extension",
      header: t("files.extension"),
      width: "120px",
      sortable: true,
      render: (x) => <span className="font-mono">.{x.extension}</span>,
    },
    {
      id: "category",
      header: t("common.category"),
      width: "minmax(130px,1.6fr)",
      render: (x) => <CategoryLabel id={x.categoryId} full />,
    },
    {
      id: "flags",
      header: t("extensions.behaviour"),
      width: "minmax(110px,1.6fr)",
      drop: 1,
      render: (x) => (
        <span className="flex gap-1">
          {x.overridden && <Badge tone="accent">{t("extensions.changed")}</Badge>}
          {x.ignored && <Badge>{t("extensions.ignored")}</Badge>}
          {x.protected && <Badge tone="info">{t("extensions.protected")}</Badge>}
          {!x.aiAllowed && <Badge>{t("extensions.noAi")}</Badge>}
        </span>
      ),
    },
    {
      id: "rules",
      header: t("nav.rules"),
      width: "60px",
      drop: 2,
      align: "right",
      render: (x) => (x.ruleCount ? f.num(x.ruleCount) : "–"),
    },
    {
      id: "files",
      header: t("extensions.files"),
      width: "80px",
      align: "right",
      sortable: true,
      render: (x) => (x.fileCount ? f.num(x.fileCount) : "–"),
    },
    {
      id: "size",
      header: t("common.size"),
      width: "86px",
      align: "right",
      sortable: true,
      render: (x) => (x.totalSize ? f.bytes(x.totalSize) : "–"),
    },
    {
      id: "edit",
      header: "",
      width: "28px",
      render: (x) => (
        <IconButton
          icon={Pencil}
          size={13}
          label={t("extensions.editNamed", { ext: x.extension })}
          onClick={() => setEditing(x)}
        />
      ),
    },
  ];
  return (
    <Page
      fill
      title={t("nav.extensions")}
      description={t("extensions.intro")}
      actions={
        <>
          <Button icon={FolderTree} onClick={() => void navigate("/categories")}>
            {t("nav.categories")}
          </Button>
          <Button
            icon={RotateCcw}
            busy={resetAll.isPending}
            disabled={!query.data?.some((x) => x.overridden)}
            onClick={() => void ask()}
          >
            {t("extensions.resetAll")}
          </Button>
          <Button variant="primary" icon={Plus} onClick={() => setEditing(newExtension())}>
            {t("extensions.add")}
          </Button>
        </>
      }
    >
      <Toolbar>
        <SearchInput value={text} onChange={setText} label={t("files.extension")} />
        <CategorySelect
          value={category}
          onChange={setCategory}
          label={t("common.category")}
          empty={t("files.allCategories")}
        />
        <Checkbox checked={present} onChange={setPresent}>
          {t("extensions.onlyPresent")}
        </Checkbox>
        <Checkbox checked={changed} onChange={setChanged}>
          {t("extensions.onlyChanged")}
        </Checkbox>
      </Toolbar>
      <QueryView query={query}>
        {() =>
          rows.length ? (
            <VirtualTable
              className="flex-1"
              label={t("nav.extensions")}
              columns={columns}
              rows={rows}
              rowKey={(x) => x.extension}
              sort={sort}
              onSort={setSort}
              onActivate={setEditing}
            />
          ) : (
            <EmptyState icon={FileType2} title={t("extensions.empty")} />
          )
        }
      </QueryView>
      {editing && (
        <ExtensionEditor key={editing.extension} value={editing} onClose={() => setEditing(null)} onEdit={setEditing} />
      )}
    </Page>
  );
}
