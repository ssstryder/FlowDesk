import {
  File,
  FileText,
  FileType2,
  Folder,
  History,
  Keyboard,
  Play,
  Radar,
  Settings,
  Sparkles,
  Tag,
  Undo2,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EXTRA_PAGES, NAV_ITEMS, SETTINGS_SECTIONS } from "@/lib/nav";
import { dirname, tildify } from "@/lib/paths";
import { useUi } from "@/stores/ui";
import type { SearchHit } from "@/types/ipc";
import { useMonitoring } from "./useMonitoring";
import { useUndo } from "./useUndo";

export interface PaletteEntry {
  id: string;
  title: string;
  subtitle?: string;
  hint?: string;
  icon: LucideIcon;
  run: () => void;
  keepOpen?: boolean;
}

export function usePaletteActions(): PaletteEntry[] {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const open = useUi((s) => s.open);
  const monitoring = useMonitoring();
  const undo = useUndo();
  return [
    {
      id: "organize",
      title: t("shortcuts.organize"),
      icon: Sparkles,
      hint: "⇧⌘O",
      run: () => open("quick", "organize"),
    },
    { id: "simulate", title: t("shortcuts.simulate"), icon: Play, hint: "⇧⌘S", run: () => open("quick", "simulate") },
    { id: "undo", title: t("history.undoLast"), icon: Undo2, run: undo.last },
    {
      id: "monitoring",
      title: t(monitoring.paused ? "monitoring.resumeAll" : "monitoring.pauseAll"),
      icon: Radar,
      run: monitoring.toggle,
    },
    { id: "help", title: t("shortcuts.title"), icon: Keyboard, hint: "⌘/", run: () => open("shortcuts") },
    ...[...NAV_ITEMS, ...EXTRA_PAGES].map((n) => ({
      id: `nav-${n.id}`,
      title: t(`nav.${n.id}`),
      icon: n.icon,
      run: () => void navigate(n.path),
    })),
    ...SETTINGS_SECTIONS.map((s) => ({
      id: `settings-${s}`,
      title: `${t("nav.settings")}: ${t(`settings.sections.${s}`)}`,
      icon: Settings,
      run: () => void navigate(`/settings?section=${s}`),
    })),
  ];
}

const HIT_ICON: Record<Exclude<SearchHit["type"], "file">, LucideIcon> = {
  location: Folder,
  rule: Workflow,
  operation: History,
  category: Tag,
  extension: FileType2,
  report: FileText,
};

export function useHitEntry() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setPreview = useUi((s) => s.setPreview);
  return (hit: SearchHit): PaletteEntry =>
    hit.type === "file"
      ? {
          id: `file-${hit.file.id}`,
          title: hit.file.name,
          subtitle: tildify(dirname(hit.file.path)),
          hint: t("search.types.file"),
          icon: File,
          run: () => setPreview(hit.file.path),
        }
      : {
          id: `${hit.type}-${hit.id}`,
          title: hit.title,
          subtitle: hit.subtitle,
          hint: t(`search.types.${hit.type}`),
          icon: HIT_ICON[hit.type],
          run: () => void navigate(hit.route),
        };
}
