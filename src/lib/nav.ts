import {
  Activity,
  Archive,
  Bell,
  Bot,
  Clock,
  CopyCheck,
  FileType2,
  FolderTree,
  HardDrive,
  History,
  Info,
  LayoutDashboard,
  LayoutPanelLeft,
  LifeBuoy,
  FileChartColumn,
  Folders,
  Radar,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: string;
  path: string;
  icon: LucideIcon;
}
export const NAV: { id: string; items: NavItem[] }[] = [
  {
    id: "main",
    items: [
      { id: "dashboard", path: "/", icon: LayoutDashboard },
      { id: "organize", path: "/organize", icon: Sparkles },
      { id: "locations", path: "/locations", icon: Folders },
      { id: "search", path: "/search", icon: Search },
    ],
  },
  {
    id: "analysis",
    items: [
      { id: "storage", path: "/storage", icon: HardDrive },
      { id: "space", path: "/space", icon: LayoutPanelLeft },
      { id: "duplicates", path: "/duplicates", icon: CopyCheck },
      { id: "oldFiles", path: "/old-files", icon: Clock },
      { id: "largeFiles", path: "/large-files", icon: Scale },
      { id: "archives", path: "/archives", icon: Archive },
      { id: "extensions", path: "/extensions", icon: FileType2 },
    ],
  },
  {
    id: "automation",
    items: [
      { id: "rules", path: "/rules", icon: Workflow },
      { id: "monitoring", path: "/monitoring", icon: Radar },
      { id: "ai", path: "/ai", icon: Bot },
    ],
  },
  {
    id: "management",
    items: [
      { id: "history", path: "/history", icon: History },
      { id: "recovery", path: "/recovery", icon: LifeBuoy },
      { id: "reports", path: "/reports", icon: FileChartColumn },
      { id: "notifications", path: "/notifications", icon: Bell },
    ],
  },
  {
    id: "system",
    items: [
      { id: "settings", path: "/settings", icon: Settings },
      { id: "privacy", path: "/privacy", icon: ShieldCheck },
      { id: "diagnostics", path: "/diagnostics", icon: Activity },
      { id: "about", path: "/about", icon: Info },
    ],
  },
];
/** Reachable from other pages, not in the sidebar. */
export const EXTRA_PAGES: NavItem[] = [{ id: "categories", path: "/categories", icon: FolderTree }];
export const NAV_ITEMS = NAV.flatMap((g) => g.items);

export function findPage(pathname: string): { group: string | null; item: NavItem } | null {
  for (const g of NAV) {
    const item = g.items.find((i) => i.path === pathname);
    if (item) return { group: g.id, item };
  }
  const extra = EXTRA_PAGES.find((i) => i.path === pathname);
  return extra ? { group: "analysis", item: extra } : null;
}

export const SETTINGS_SECTIONS = [
  "general",
  "appearance",
  "organization",
  "ai",
  "security",
  "performance",
  "notifications",
  "data",
  "advanced",
] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];
