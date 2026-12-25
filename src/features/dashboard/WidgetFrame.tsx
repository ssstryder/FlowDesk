import { ChevronRight, EyeOff, GripVertical } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import type { useSortable } from "@dnd-kit/sortable";
import { IconButton } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { cn } from "@/lib/cn";
import type { WidgetLayout } from "@/types/ipc";
import type { WidgetDef } from "./types";

interface Props {
  id: string;
  def: WidgetDef;
  size: WidgetLayout["size"];
  editing: boolean;
  handle: Pick<ReturnType<typeof useSortable>, "attributes" | "listeners">;
  onResize: (size: WidgetLayout["size"]) => void;
  onHide: () => void;
  children: ReactNode;
}
const SIZES = [
  { value: "s", label: "S" },
  { value: "m", label: "M" },
  { value: "l", label: "L" },
] as const;

export function WidgetFrame({ id, def, size, editing, handle, onResize, onHide, children }: Props) {
  const { t } = useTranslation();
  const title = t(`dashboard.widgets.${id}`);
  return (
    <section
      aria-label={title}
      className={cn("card flex h-full flex-col overflow-hidden", editing && "border-dashed border-line-strong")}
    >
      <header className="flex h-9 shrink-0 items-center gap-2 px-3.5 pt-1 text-text2">
        {editing ? (
          <button
            type="button"
            {...handle.attributes}
            {...handle.listeners}
            aria-label={t("dashboard.move", { name: title })}
            className="-ml-1.5 cursor-grab rounded-sm p-1 hover:bg-hover"
          >
            <GripVertical size={14} aria-hidden />
          </button>
        ) : (
          <def.icon size={14} aria-hidden className="shrink-0" />
        )}
        {def.path && !editing ? (
          <Link
            to={def.path}
            className="group flex min-w-0 items-center gap-0.5 rounded-sm font-medium hover:text-text"
          >
            <h2 className="truncate">{title}</h2>
            <ChevronRight size={13} aria-hidden className="opacity-0 group-hover:opacity-100" />
          </Link>
        ) : (
          <h2 className="truncate font-medium">{title}</h2>
        )}
        {editing && (
          <span className="ml-auto flex items-center">
            <Segmented value={size} options={SIZES} onChange={onResize} label={t("dashboard.size", { name: title })} />
            <IconButton icon={EyeOff} size={14} label={t("dashboard.hide", { name: title })} onClick={onHide} />
          </span>
        )}
      </header>
      <div
        className={cn("min-h-0 flex-1 overflow-hidden px-3.5 pt-1 pb-3", editing && "pointer-events-none opacity-60")}
        inert={editing}
      >
        {children}
      </div>
    </section>
  );
}
