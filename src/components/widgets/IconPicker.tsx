import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import { iconFor, PICKABLE_ICONS } from "@/lib/icons";

export function IconPicker({
  value,
  onChange,
  color,
}: {
  value: string;
  onChange: (icon: string) => void;
  color?: string;
}) {
  const { t } = useTranslation();
  const names = PICKABLE_ICONS.includes(value) ? PICKABLE_ICONS : [value, ...PICKABLE_ICONS];
  return (
    <div role="radiogroup" aria-label={t("common.icon")} className="flex flex-wrap gap-1">
      {names.map((name) => {
        const Icon = iconFor(name);
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={name === value}
            aria-label={name.replaceAll("-", " ")}
            onClick={() => onChange(name)}
            className={cn(
              "flex size-8 items-center justify-center rounded-sm border",
              name === value ? "border-accent/60 bg-accent/12" : "border-transparent hover:bg-hover",
            )}
          >
            <Icon size={16} style={{ color }} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
