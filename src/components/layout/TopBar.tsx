import { ChevronRight, PanelLeft, Search, Settings, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { useBoot } from "@/hooks/useSettings";
import { useCycleSidebar } from "@/hooks/useShortcuts";
import { cn } from "@/lib/cn";
import { findPage } from "@/lib/nav";
import { useUi } from "@/stores/ui";
import { AiIndicator, MonitoringToggle } from "./StatusControls";
import { NotificationCenter } from "./NotificationCenter";
import { TaskIndicator } from "./TaskIndicator";

export function TopBar() {
  const { t } = useTranslation();
  const boot = useBoot();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cycleSidebar = useCycleSidebar();
  const open = useUi((s) => s.open);
  const page = findPage(pathname);
  const hidden = boot.settings.appearance.sidebar === "hidden";
  return (
    <header
      data-tauri-drag-region
      className={cn(
        "app-chrome flex h-[44px] shrink-0 items-center gap-1.5 border-b border-line pr-3",
        hidden ? "pl-[84px]" : "pl-3",
      )}
    >
      <IconButton icon={PanelLeft} label={t("top.sidebar")} hint="⌘B" onClick={cycleSidebar} />
      <nav
        aria-label={t("top.breadcrumbs")}
        data-tauri-drag-region
        className="flex min-w-0 flex-1 items-center gap-1 text-text2"
      >
        {page?.group && (
          <>
            <span className="pointer-events-none truncate max-[1080px]:hidden">{t(`nav.groups.${page.group}`)}</span>
            <ChevronRight size={12} aria-hidden className="pointer-events-none shrink-0 max-[1080px]:hidden" />
          </>
        )}
        <span aria-current="page" className="pointer-events-none truncate font-medium text-text">
          {page ? t(`nav.${page.item.id}`) : "FlowDesk"}
        </span>
        {boot.devMode && (
          <Tooltip text={t("app.devHint")}>
            <span className="ml-2">
              <Badge tone="warning">{t("app.dev")}</Badge>
            </span>
          </Tooltip>
        )}
      </nav>
      <button
        type="button"
        onClick={() => open("palette")}
        aria-label={t("top.search")}
        className="flex h-7 w-52 items-center gap-2 rounded-sm border border-line bg-inset px-2 text-text2 transition hover:border-line-strong hover:text-text max-[1080px]:w-32"
      >
        <Search size={13} aria-hidden />
        <span className="flex-1 truncate text-left">{t("top.searchPlaceholder")}</span>
        <kbd className="font-sans text-xs text-text3">⌘K</kbd>
      </button>
      <Button variant="primary" icon={Sparkles} onClick={() => open("quick", "organize")} className="mx-1">
        {t("top.organize")}
      </Button>
      <TaskIndicator />
      <MonitoringToggle />
      <AiIndicator />
      <NotificationCenter />
      <IconButton icon={Settings} label={t("nav.settings")} hint="⌘," onClick={() => void navigate("/settings")} />
    </header>
  );
}
