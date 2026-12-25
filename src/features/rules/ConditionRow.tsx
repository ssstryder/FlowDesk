import { useTranslation } from "react-i18next";
import { NumberInput, Select, Slider, TextInput } from "@/components/ui/Fields";
import { CategorySelect } from "@/components/widgets/CategorySelect";
import { useFormat } from "@/hooks/useFormat";
import { changeField, FIELD_KIND, FIELDS, opLabel, opsFor } from "@/lib/ruleModel";
import type { RuleCondition } from "@/types/ipc";

type Condition = Extract<RuleCondition, { type: "condition" }>;
const MB = 1_000_000;

export function ConditionRow({ value: c, onChange }: { value: Condition; onChange: (c: Condition) => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const kind = FIELD_KIND[c.field];
  const label = t("rules.value");
  const set = (value: string) => onChange({ ...c, value });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={c.field}
        label={t("rules.field")}
        onChange={(field) => onChange(changeField(c, field))}
        options={FIELDS.map((x) => ({ value: x, label: t(`rules.fields.${x}`) }))}
        className="w-44"
      />
      <Select
        value={c.op}
        label={t("rules.operator")}
        onChange={(op) => onChange({ ...c, op })}
        options={opsFor(c.field).map((x) => ({
          value: x,
          label: t(`rules.ops.${opLabel(c.field, x)}`),
        }))}
        className="w-40"
      />
      {kind === "text" && (
        <TextInput
          value={c.value}
          onChange={set}
          aria-label={label}
          placeholder={t(`rules.placeholders.${c.field}`)}
          className="min-w-40 flex-1"
        />
      )}
      {kind === "category" && <CategorySelect value={c.value} onChange={set} label={label} />}
      {kind === "size" && (
        <NumberInput
          value={Number(c.value) / MB}
          min={0}
          max={10_000_000}
          step={0.1}
          label={label}
          unit="MB"
          onChange={(v) => set(String(Math.round(v * MB)))}
        />
      )}
      {kind === "days" && (
        <NumberInput
          value={Number(c.value)}
          min={0}
          max={36500}
          label={label}
          unit={t("oldFiles.unit")}
          onChange={(v) => set(String(Math.round(v)))}
        />
      )}
      {kind === "date" && <TextInput type="date" value={c.value} onChange={set} aria-label={label} />}
      {kind === "confidence" && (
        <Slider
          value={Number(c.value)}
          min={0}
          max={1}
          step={0.05}
          label={label}
          format={f.percent}
          onChange={(v) => set(String(v))}
        />
      )}
    </div>
  );
}
