import { Plus, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, IconButton } from "@/components/ui/Button";
import { Select, TextInput } from "@/components/ui/Fields";
import type { Exclusion } from "@/types/ipc";

const KINDS: Exclusion["kind"][] = ["folder", "file", "extension", "pattern", "regex"];

/** Edits a list of exclusions. Values are validated again by the backend. */
export function ExclusionEditor({ value, onChange }: { value: Exclusion[]; onChange: (v: Exclusion[]) => void }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<Exclusion["kind"]>("folder");
  const [text, setText] = useState("");
  const clean = kind === "extension" ? text.trim().replace(/^\./, "").toLowerCase() : text.trim();
  const add = () => {
    if (!clean) return;
    if (!value.some((x) => x.kind === kind && x.value === clean)) onChange([...value, { kind, value: clean }]);
    setText("");
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Select
          value={kind}
          onChange={setKind}
          label={t("exclusions.kind")}
          options={KINDS.map((k) => ({ value: k, label: t(`exclusions.kinds.${k}`) }))}
          className="w-40"
        />
        <TextInput
          value={text}
          data-pending={clean ? "" : undefined}
          onChange={setText}
          aria-label={t("exclusions.value")}
          placeholder={t(`exclusions.hints.${kind}`)}
          className="min-w-0 flex-1"
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            add();
          }}
        />
        <Button icon={Plus} onClick={add} disabled={!clean}>
          {t("common.add")}
        </Button>
      </div>
      {value.length === 0 ? (
        <p className="text-sm text-text3">{t("exclusions.empty")}</p>
      ) : (
        <ul className="divide-y divide-line rounded-md border border-line">
          {value.map((x) => (
            <li key={`${x.kind}:${x.value}`} className="flex h-8 items-center gap-3 pr-1 pl-3">
              <span className="w-32 shrink-0 text-text2">{t(`exclusions.kinds.${x.kind}`)}</span>
              <span className="selectable min-w-0 flex-1 truncate font-mono text-sm">{x.value}</span>
              <IconButton
                icon={X}
                size={13}
                label={t("common.removeItem", { item: x.value })}
                onClick={() => onChange(value.filter((y) => y !== x))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
