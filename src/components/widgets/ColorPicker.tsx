import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ACCENTS, readableOn } from "@/lib/color";

export function ColorPicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (hex: string) => void;
  label: string;
}) {
  const { t } = useTranslation();
  const current = value.toUpperCase();
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1.5">
      {ACCENTS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={t(`colors.${c.slice(1)}`)}
          aria-pressed={c === current}
          onClick={() => onChange(c)}
          className="flex size-5 items-center justify-center rounded-full border border-black/20"
          style={{ background: c }}
        >
          {c === current && <Check size={12} strokeWidth={3} color={readableOn(c)} aria-hidden />}
        </button>
      ))}
      <input
        type="color"
        aria-label={t("colors.custom")}
        title={t("colors.custom")}
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className="ml-1 h-6 w-8 rounded-sm border border-line-strong bg-transparent p-0.5"
      />
    </div>
  );
}
