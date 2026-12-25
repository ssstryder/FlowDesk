import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCategories } from "@/hooks/useCategories";
import { CategoryLabel } from "./CategoryLabel";
import { CategorySelect } from "./CategorySelect";

/** Several categories shown as removable chips. */
export function CategoryPicker({
  values,
  onChange,
  label,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  label: string;
}) {
  const { t } = useTranslation();
  const { fullName } = useCategories();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {values.map((id) => (
        <span key={id} className="inline-flex h-7 items-center gap-1 rounded-sm border border-line bg-inset pr-1 pl-2">
          <CategoryLabel id={id} full />
          <button
            type="button"
            aria-label={t("common.removeItem", { item: fullName(id) })}
            onClick={() => onChange(values.filter((x) => x !== id))}
            className="rounded-sm p-0.5 text-text2 hover:text-text"
          >
            <X size={12} aria-hidden />
          </button>
        </span>
      ))}
      <CategorySelect
        value=""
        empty={t("categories.choose")}
        label={label}
        onChange={(id) => id && !values.includes(id) && onChange([...values, id])}
      />
    </div>
  );
}
