import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Page } from "@/components/layout/Page";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { CategoryLabel } from "@/components/widgets/CategoryLabel";
import { useCategoriesQuery } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { useCategories } from "@/hooks/useCategories";
import { useFormat } from "@/hooks/useFormat";
import { UNKNOWN_CATEGORY } from "@/lib/categories";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import type { Category } from "@/types/ipc";
import { CategoryEditor, type CategoryDraft } from "./CategoryEditor";

export default function CategoriesPage() {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useCategoriesQuery();
  const categories = useCategories();
  const [draft, setDraft] = useState<CategoryDraft | null>(null);
  const remove = useAction(api.deleteCategory, { success: t("categories.deleted") });
  const ask = async (c: Category) => {
    if (
      await confirm({
        title: t("categories.deleteTitle", { name: categories.name(c.id) }),
        body: t("categories.deleteBody"),
        confirmLabel: t("common.delete"),
        danger: true,
      })
    )
      remove.mutate(c.id);
  };
  const create = (parentId: string | null) =>
    setDraft({ id: null, parentId, name: "", icon: "folder", color: categories.get(parentId)?.color ?? "#6366F1" });
  return (
    <Page
      title={t("nav.categories")}
      width="normal"
      description={t("categories.intro")}
      actions={
        <Button variant="primary" icon={Plus} onClick={() => create(null)}>
          {t("categories.add")}
        </Button>
      }
    >
      <QueryView query={query}>
        {() =>
          categories.flat.length === 0 ? (
            <EmptyState icon={FolderTree} title={t("categories.empty")} />
          ) : (
            <ul className="card divide-y divide-line overflow-hidden">
              {categories.flat.map(({ category: c, depth }) => {
                const name = categories.name(c.id);
                return (
                  <li
                    key={c.id}
                    className="flex h-10 items-center gap-3 pr-2 hover:bg-hover"
                    style={{ paddingLeft: 14 + depth * 22 }}
                  >
                    <span className="min-w-0 flex-1">
                      <CategoryLabel id={c.id} />
                    </span>
                    {!c.builtin && <Badge tone="accent">{t("categories.custom")}</Badge>}
                    <span className="w-44 text-right text-sm text-text2 tabular-nums">
                      {c.fileCount > 0 &&
                        `${t("common.files", { count: c.fileCount, n: f.num(c.fileCount) })} · ${f.bytes(c.totalSize)}`}
                    </span>
                    <span className="flex w-[84px] justify-end">
                      {depth < 3 && c.id !== UNKNOWN_CATEGORY && (
                        <IconButton
                          icon={Plus}
                          size={14}
                          label={t("categories.addInside", { name })}
                          onClick={() => create(c.id)}
                        />
                      )}
                      <IconButton
                        icon={Pencil}
                        size={13}
                        label={t("categories.editNamed", { name })}
                        onClick={() =>
                          setDraft({
                            id: c.id,
                            parentId: c.parentId,
                            name,
                            icon: c.icon,
                            color: c.color,
                            resettable: c.builtin && c.customName !== null,
                          })
                        }
                      />
                      {!c.builtin && (
                        <IconButton
                          icon={Trash2}
                          size={13}
                          label={t("categories.deleteNamed", { name })}
                          onClick={() => void ask(c)}
                        />
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryView>
      {draft && <CategoryEditor key={draft.id ?? "new"} draft={draft} onClose={() => setDraft(null)} />}
    </Page>
  );
}
