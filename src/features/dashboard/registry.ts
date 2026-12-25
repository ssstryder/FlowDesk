import {
  Activity,
  Bot,
  CalendarClock,
  Clock,
  CopyCheck,
  FileType2,
  Files,
  Folders,
  Gauge,
  HardDrive,
  HeartPulse,
  History,
  ListChecks,
  ChartPie,
  Radar,
  Recycle,
  Scale,
  Shapes,
  Sparkles,
  SquareSplitHorizontal,
} from "lucide-react";
import * as charts from "./widgets/charts";
import * as stats from "./widgets/stats";
import * as status from "./widgets/status";
import type { WidgetDef } from "./types";

export const WIDGETS: Record<string, WidgetDef> = {
  analyzed: { icon: Files, path: "/storage", Component: stats.Analyzed },
  organized: { icon: Sparkles, path: "/history", Component: stats.Organized },
  monitored: { icon: Folders, path: "/locations", Component: stats.Monitored },
  reclaimable: { icon: Recycle, path: "/duplicates", Component: stats.Reclaimable },
  duplicates: { icon: CopyCheck, path: "/duplicates", Component: stats.Duplicates },
  oldFiles: { icon: Clock, path: "/old-files", Component: stats.OldFiles },
  largeFiles: { icon: Scale, path: "/large-files", Component: stats.LargeFiles },
  health: { icon: HeartPulse, path: "/diagnostics", Component: status.Health },
  lastSession: { icon: History, path: "/history", Component: status.LastSession },
  nextRun: { icon: CalendarClock, path: "/monitoring", Component: status.NextRun },
  monitoring: { icon: Radar, path: "/monitoring", Component: status.Monitoring },
  gemini: { icon: Bot, path: "/ai", Component: status.Gemini },
  recentOps: { icon: ListChecks, path: "/history", Component: status.RecentOps },
  byCategory: { icon: ChartPie, path: "/storage", Component: charts.ByCategory },
  fileTypes: { icon: Shapes, path: "/categories", Component: charts.FileTypes },
  extensions: { icon: FileType2, path: "/extensions", Component: charts.Extensions },
  activity: { icon: Activity, path: "/history", Component: charts.ActivityOverTime },
  localVsAi: { icon: SquareSplitHorizontal, path: "/ai", Component: charts.LocalVsAi },
  storageUse: { icon: HardDrive, path: "/storage", Component: charts.StorageUse },
  apiUsage: { icon: Gauge, path: "/ai", Component: charts.ApiUsage },
};
