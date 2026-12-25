import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { categoryName, flattenCategories, rootOf } from "@/lib/categories";
import type { Category } from "@/types/ipc";
import { useCategoriesQuery } from "./queries";

export function useCategories() {
  const { data } = useCategoriesQuery();
  const { i18n, t } = useTranslation();
  return useMemo(() => {
    const list = data ?? [];
    const byId = new Map<string, Category>(list.map((c) => [c.id, c]));
    const get = (id: string | null | undefined) => (id ? byId.get(id) : undefined);
    const name = (id: string | null | undefined) => {
      const c = get(id);
      return c ? categoryName(c, i18n.language) : id ? id : t("common.none");
    };
    /** "Documents › Finance › Invoices" */
    const fullName = (id: string | null | undefined) => {
      const parts: string[] = [];
      let c = get(id);
      while (c && parts.length < 6) {
        parts.unshift(categoryName(c, i18n.language));
        c = get(c.parentId);
      }
      return parts.length ? parts.join(" › ") : name(id);
    };
    const color = (id: string | null | undefined) => get(id)?.color ?? get(rootOf(id ?? ""))?.color ?? "var(--cat-8)";
    return {
      list,
      flat: flattenCategories(list),
      get,
      name,
      fullName,
      color,
      icon: (id?: string | null) => get(id)?.icon,
    };
  }, [data, i18n.language, t]);
}
