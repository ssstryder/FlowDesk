import { useCategories } from "@/hooks/useCategories";
import { NamedIcon } from "@/components/ui/NamedIcon";

export function CategoryLabel({ id, full }: { id: string | null; full?: boolean }) {
  const c = useCategories();
  const name = full ? c.fullName(id) : c.name(id);
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 align-middle" title={c.fullName(id)}>
      <NamedIcon name={c.icon(id)} size={13} className="shrink-0" style={{ color: c.color(id) }} aria-hidden />
      <span className="truncate">{name}</span>
    </span>
  );
}
