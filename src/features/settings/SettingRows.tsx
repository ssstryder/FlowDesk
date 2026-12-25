import { Row } from "@/components/ui/Card";
import { NumberInput, Select, Switch, type Option } from "@/components/ui/Fields";

export const SwitchRow = ({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <Row label={label} hint={hint}>
    <Switch checked={checked} onChange={onChange} label={label} disabled={disabled} />
  </Row>
);
export const SelectRow = <V extends string>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: V;
  options: Option<V>[];
  onChange: (v: V) => void;
}) => (
  <Row label={label} hint={hint}>
    <Select value={value} options={options} onChange={onChange} label={label} />
  </Row>
);
export const NumberRow = ({
  label,
  hint,
  ...rest
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  unit?: string;
}) => (
  <Row label={label} hint={hint}>
    <NumberInput label={label} {...rest} />
  </Row>
);
