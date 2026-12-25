import { X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  values: string[];
  onChange: (values: string[]) => void;
  label: string;
  placeholder?: string;
  normalize?: (raw: string) => string;
}
export function TagInput({ values, onChange, label, placeholder, normalize = (v) => v.trim() }: Props) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");
  const add = () => {
    const value = normalize(draft);
    if (value && !values.includes(value)) onChange([...values, value]);
    setDraft("");
  };
  return (
    <div className="flex min-h-7 w-full flex-wrap items-center gap-1 rounded-sm border border-line-strong bg-inset px-1.5 py-1">
      {values.map((v) => (
        <span key={v} className="inline-flex h-5 items-center gap-1 rounded-sm bg-active pr-0.5 pl-1.5 text-sm">
          {v}
          <button
            type="button"
            aria-label={t("common.removeItem", { item: v })}
            onClick={() => onChange(values.filter((x) => x !== v))}
            className="rounded-sm p-0.5 text-text2 hover:text-text"
          >
            <X size={11} aria-hidden />
          </button>
        </span>
      ))}
      <input
        aria-label={label}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          } else if (e.key === "Backspace" && !draft && values.length) onChange(values.slice(0, -1));
        }}
        className="h-5 min-w-24 flex-1 bg-transparent px-1 outline-none"
      />
    </div>
  );
}
