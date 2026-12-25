import { Ellipsis, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";
import { Popover, type PopoverTrigger } from "./Popover";

export interface MenuItem {
  label: string;
  icon?: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  disabled?: boolean;
  separated?: boolean;
}

interface Props {
  items: MenuItem[];
  label?: string;
  trigger?: (props: PopoverTrigger) => React.ReactNode;
  align?: "start" | "end";
}

export function Menu({ items, label, trigger, align }: Props) {
  const { t } = useTranslation();
  const name = label ?? t("common.moreActions");
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const nodes = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=menuitem]:not([disabled])")];
    const i = nodes.indexOf(document.activeElement as HTMLElement);
    nodes[(i + step + nodes.length) % nodes.length]?.focus();
  };
  return (
    <Popover
      role="menu"
      label={name}
      align={align}
      className="min-w-48 p-1"
      trigger={trigger ?? ((p) => <IconButton {...p} icon={Ellipsis} label={name} />)}
    >
      {(close) => (
        <div onKeyDown={onKeyDown}>
          {items.map((item) => (
            <div key={item.label}>
              {item.separated && <hr className="my-1 border-line" />}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  close();
                  item.onSelect();
                }}
                className={cn(
                  "flex h-7 w-full items-center gap-2 rounded-sm px-2 text-left outline-none hover:bg-accent-strong hover:text-accent-on focus:bg-accent-strong focus:text-accent-on disabled:pointer-events-none disabled:opacity-40",
                  item.danger && "text-error-text",
                )}
              >
                {item.icon ? <item.icon size={14} aria-hidden /> : <span className="w-3.5" />}
                <span className="truncate">{item.label}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </Popover>
  );
}
