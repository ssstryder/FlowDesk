import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PathText } from "@/components/ui/PathText";
import { useFormat } from "@/hooks/useFormat";
import { cn } from "@/lib/cn";
import { NamedIcon } from "@/components/ui/NamedIcon";
import type { Location } from "@/types/ipc";
import { LocationStatusBadge } from "./LocationStatus";

interface Props {
  locations: Location[];
  value: string | null;
  onChange: (id: string) => void;
}
export function LocationPicker({ locations, value, onChange }: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  const sorted = [...locations].sort((a, b) => Number(b.favorite) - Number(a.favorite));
  return (
    <div role="radiogroup" aria-label={t("organize.chooseLocation")} className="grid grid-cols-1 gap-1.5">
      {sorted.map((l) => {
        const disabled = !l.enabled || l.status !== "ok";
        const selected = l.id === value;
        return (
          <button
            key={l.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(l.id)}
            className={cn(
              "flex items-center gap-3 rounded-md border px-3 py-2 text-left transition disabled:opacity-55",
              selected ? "border-accent/60 bg-accent/10" : "border-line hover:bg-hover",
            )}
          >
            <NamedIcon
              name={l.icon}
              size={18}
              strokeWidth={1.7}
              className={selected ? "text-accent-text" : "text-text2"}
              aria-hidden
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{l.name}</span>
              <PathText path={l.path} className="pointer-events-none" />
            </span>
            {l.status !== "ok" ? (
              <LocationStatusBadge location={l} />
            ) : (
              <span className="text-sm text-text2 tabular-nums">
                {t("common.files", { count: l.fileCount, n: f.num(l.fileCount) })}
              </span>
            )}
            <Check size={15} className={cn("text-accent-text", !selected && "invisible")} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
