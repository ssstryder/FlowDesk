import { Select } from "@/components/ui/Fields";
import { useLocations } from "@/hooks/queries";

export function LocationSelect({
  value,
  onChange,
  label,
  empty,
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  label: string;
  empty?: string;
  className?: string;
}) {
  const { data } = useLocations();
  const options = (data ?? []).map((l) => ({ value: l.id, label: l.name }));
  if (empty !== undefined) options.unshift({ value: "", label: empty });
  return <Select value={value} options={options} onChange={onChange} label={label} className={className ?? "w-44"} />;
}
