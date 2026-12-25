import { useCategories } from "@/hooks/useCategories";
import { Select } from "@/components/ui/Fields";

interface Props {
  value: string;
  onChange: (id: string) => void;
  label: string;
  /** Text of an extra empty option. */
  empty?: string;
  className?: string;
  disabled?: boolean;
}
export function CategorySelect({ value, onChange, label, empty, className, disabled }: Props) {
  const c = useCategories();
  const options = c.flat.map(({ category, depth }) => ({
    value: category.id,
    label: `${"   ".repeat(depth)}${c.name(category.id)}`,
  }));
  if (empty !== undefined) options.unshift({ value: "", label: empty });
  return (
    <Select
      value={value}
      options={options}
      onChange={onChange}
      label={label}
      className={className ?? "w-48"}
      disabled={disabled}
    />
  );
}
