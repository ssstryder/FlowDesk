import type { Category } from "@/types/ipc";

export const UNKNOWN_CATEGORY = "unknown";
export const categoryName = (c: Category, lang: string) =>
  c.customName ?? (lang.startsWith("pt") ? c.namePt : c.nameEn);
export const rootOf = (id: string) => id.split(".")[0] ?? id;

/** Depth-first order with depth, for indented selects and the category tree. */
export function flattenCategories(categories: Category[]): { category: Category; depth: number }[] {
  const children = new Map<string | null, Category[]>();
  const ids = new Set(categories.map((c) => c.id));
  for (const c of categories) {
    const parent = c.parentId && ids.has(c.parentId) ? c.parentId : null;
    children.set(parent, [...(children.get(parent) ?? []), c]);
  }
  const out: { category: Category; depth: number }[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const category of children.get(parent) ?? []) {
      out.push({ category, depth });
      walk(category.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}
