import { X } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";

interface Props {
  values: string[];
  onChange: (values: string[]) => void;
  label: string;
  placeholder?: string;
  normalize?: (raw: string) => string;
  /** Shown when `normalize` rejects the text, which then stays in the field. */
  invalid?: string;
}
export function TagInput({ values, onChange, label, placeholder, normalize = (v) => v.trim(), invalid }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const [draft, setDraft] = useState("");
  const [rejected, setRejected] = useState(false);
  const add = () => {
    const value = normalize(draft);
    if (!value && invalid && draft.trim()) return setRejected(true);
    if (value && !values.includes(value)) onChange([...values, value]);
    setDraft("");
  };
  const field = (
    <div
      className={cn(
        "flex min-h-7 w-full flex-wrap items-center gap-1 rounded-sm border bg-inset px-1.5 py-1 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-1 has-[input:focus-visible]:outline-accent",
        rejected ? "border-error" : "border-line-strong",
      )}
    >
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
        data-pending={draft.trim() ? "" : undefined}
        aria-invalid={rejected || undefined}
        aria-describedby={rejected ? id : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          setRejected(false);
        }}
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
  if (!invalid) return field;
  return (
    <div className="w-full">
      {field}
      {rejected && (
        <p id={id} role="alert" className="mt-1 text-sm text-error-text">
          {invalid}
        </p>
      )}
    </div>
  );
}
