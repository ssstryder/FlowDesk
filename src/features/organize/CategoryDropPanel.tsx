import { useDroppable } from "@dnd-kit/core";
import { useTranslation } from "react-i18next";
import { useCategories } from "@/hooks/useCategories";
import { cn } from "@/lib/cn";
import { CategoryLabel } from "@/components/widgets/CategoryLabel";

export function CategoryDropPanel({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { flat } = useCategories();
  return (
    <aside
      aria-label={t("organize.dropPanel")}
      className={cn("card flex w-[210px] shrink-0 flex-col overflow-hidden max-[1050px]:w-[170px]", className)}
    >
      <p className="border-b border-line px-3 py-2 text-sm text-text2">{t("organize.dropHint")}</p>
      <ul className="min-h-0 flex-1 overflow-auto p-1.5">
        {flat.map(({ category, depth }) => (
          <Target key={category.id} id={category.id} depth={depth} />
        ))}
      </ul>
    </aside>
  );
}

function Target({ id, depth }: { id: string; depth: number }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <li
      ref={setNodeRef}
      className={cn("flex h-7 items-center rounded-sm pr-2", isOver && "bg-accent/20 outline outline-accent")}
      style={{ paddingLeft: 8 + depth * 14 }}
    >
      <CategoryLabel id={id} />
    </li>
  );
}
