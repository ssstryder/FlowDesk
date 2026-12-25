import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";
import logo from "@/assets/logo.png";
import { Tooltip } from "@/components/ui/Tooltip";
import { useDashboard, useNotifications } from "@/hooks/queries";
import { cn } from "@/lib/cn";
import { NAV, type NavItem } from "@/lib/nav";

export function Sidebar({ mode }: { mode: "expanded" | "icons" }) {
  const { t } = useTranslation();
  const compact = mode === "icons";
  const recovery = useDashboard().data?.recoveryPending ?? 0;
  const unread = useNotifications().data?.unread ?? 0;
  const badge = (id: string) => (id === "recovery" ? recovery : id === "notifications" ? unread : 0);
  return (
    <nav
      aria-label={t("nav.label")}
      className={cn(
        "app-chrome flex h-full shrink-0 flex-col border-r border-line",
        compact ? "w-[78px]" : "w-[216px]",
      )}
    >
      <div data-tauri-drag-region className="h-[44px] shrink-0" />
      {!compact && (
        <div data-tauri-drag-region className="flex items-center gap-2 px-4 pb-3">
          <img src={logo} alt="" className="pointer-events-none size-7" />
          <span className="pointer-events-none text-md font-semibold tracking-tight">FlowDesk</span>
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-2.5 pb-4">
        {NAV.map((group) => (
          <div key={group.id} role="group" aria-label={t(`nav.groups.${group.id}`)}>
            {compact ? (
              <hr className="mx-3 mb-2 border-line first-of-type:hidden" />
            ) : (
              <div className="px-2 pb-1 text-xs font-semibold text-text3">{t(`nav.groups.${group.id}`)}</div>
            )}
            {group.items.map((item) => (
              <SidebarLink key={item.id} item={item} compact={compact} badge={badge(item.id)} />
            ))}
          </div>
        ))}
      </div>
    </nav>
  );
}

function SidebarLink({ item, compact, badge }: { item: NavItem; compact: boolean; badge: number }) {
  const { t } = useTranslation();
  const label = t(`nav.${item.id}`);
  const link = (
    <NavLink
      to={item.path}
      end
      draggable={false}
      aria-label={compact ? label : undefined}
      className={({ isActive }) =>
        cn(
          "group flex items-center gap-2.5 rounded-sm transition",
          compact ? "mx-auto size-9 justify-center" : "h-7 px-2",
          isActive ? "bg-active font-medium text-text" : "text-text2 hover:bg-hover hover:text-text",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative">
            <item.icon
              size={compact ? 17 : 15}
              strokeWidth={1.8}
              aria-hidden
              className={isActive ? "text-accent-text" : undefined}
            />
            {compact && badge > 0 && <span className="absolute -top-1 -right-1 size-2 rounded-full bg-accent" />}
          </span>
          {!compact && <span className="min-w-0 flex-1 truncate">{label}</span>}
          {!compact && badge > 0 && (
            <span className="rounded-full bg-active px-1.5 text-xs text-text2 tabular-nums">{badge}</span>
          )}
        </>
      )}
    </NavLink>
  );
  return compact ? <Tooltip text={label}>{link}</Tooltip> : link;
}
