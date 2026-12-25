import {
  Bell,
  Bot,
  Cog,
  Database,
  FolderTree,
  Gauge,
  Palette,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { cn } from "@/lib/cn";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/lib/nav";
import { AdvancedSection } from "./sections/AdvancedSection";
import { AiSection } from "./sections/AiSection";
import { AppearanceSection } from "./sections/AppearanceSection";
import { DataSection } from "./sections/DataSection";
import { GeneralSection } from "./sections/GeneralSection";
import { NotificationsSection } from "./sections/NotificationsSection";
import { OrganizationSection } from "./sections/OrganizationSection";
import { PerformanceSection } from "./sections/PerformanceSection";
import { SecuritySection } from "./sections/SecuritySection";

const SECTIONS: Record<SettingsSection, { icon: LucideIcon; Component: ComponentType }> = {
  general: { icon: Cog, Component: GeneralSection },
  appearance: { icon: Palette, Component: AppearanceSection },
  organization: { icon: FolderTree, Component: OrganizationSection },
  ai: { icon: Bot, Component: AiSection },
  security: { icon: ShieldCheck, Component: SecuritySection },
  performance: { icon: Gauge, Component: PerformanceSection },
  notifications: { icon: Bell, Component: NotificationsSection },
  data: { icon: Database, Component: DataSection },
  advanced: { icon: Wrench, Component: AdvancedSection },
};

export default function SettingsPage() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const wanted = params.get("section") as SettingsSection;
  const section = SETTINGS_SECTIONS.includes(wanted) ? wanted : "general";
  const { Component } = SECTIONS[section];
  return (
    <div className="flex h-full">
      <nav aria-label={t("settings.label")} className="w-[190px] shrink-0 overflow-auto border-r border-line p-3">
        {SETTINGS_SECTIONS.map((id) => {
          const Icon = SECTIONS[id].icon;
          return (
            <button
              key={id}
              type="button"
              aria-current={id === section ? "page" : undefined}
              onClick={() => setParams({ section: id })}
              className={cn(
                "flex h-7 w-full items-center gap-2.5 rounded-sm px-2 text-left",
                id === section ? "bg-active font-medium" : "text-text2 hover:bg-hover hover:text-text",
              )}
            >
              <Icon size={14} aria-hidden className={id === section ? "text-accent-text" : undefined} />
              {t(`settings.sections.${id}`)}
            </button>
          );
        })}
      </nav>
      <div className="min-w-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-[760px] space-y-4 px-6 pt-5 pb-8">
          <h1 className="text-xl font-semibold tracking-tight">{t(`settings.sections.${section}`)}</h1>
          <Component />
        </div>
      </div>
    </div>
  );
}
