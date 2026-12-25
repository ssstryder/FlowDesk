import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import type { Dashboard, WidgetLayout } from "@/types/ipc";

export interface WidgetProps {
  data: Dashboard;
  size: WidgetLayout["size"];
}
export interface WidgetDef {
  icon: LucideIcon;
  path?: string;
  Component: ComponentType<WidgetProps>;
}
