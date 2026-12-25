import type { ComponentType } from "react";
import { createHashRouter, Navigate } from "react-router";
import { RouteError } from "@/components/feedback/ErrorBoundary";
import { LoadingState } from "@/components/feedback/states";
import { AppShell } from "@/components/layout/AppShell";
import { WindowRoot } from "./WindowRoot";

const page = (load: () => Promise<{ default: ComponentType }>) => ({
  lazy: async () => ({ Component: (await load()).default }),
  ErrorBoundary: RouteError,
});

export const createAppRouter = () =>
  createHashRouter([
    {
      Component: WindowRoot,
      ErrorBoundary: RouteError,
      HydrateFallback: LoadingState,
      children: [
        { path: "/onboarding", ...page(() => import("@/features/onboarding/OnboardingPage")) },
        { path: "/tray", ...page(() => import("@/features/tray/TrayPage")) },
        {
          Component: AppShell,
          children: [
            { index: true, ...page(() => import("@/features/dashboard/DashboardPage")) },
            { path: "/organize", ...page(() => import("@/features/organize/OrganizePage")) },
            { path: "/locations", ...page(() => import("@/features/locations/LocationsPage")) },
            { path: "/search", ...page(() => import("@/features/search/SearchPage")) },
            { path: "/space", ...page(() => import("@/features/space/SpacePage")) },
            { path: "/storage", ...page(() => import("@/features/storage/StoragePage")) },
            { path: "/duplicates", ...page(() => import("@/features/duplicates/DuplicatesPage")) },
            { path: "/old-files", ...page(() => import("@/features/old-files/OldFilesPage")) },
            { path: "/large-files", ...page(() => import("@/features/large-files/LargeFilesPage")) },
            { path: "/archives", ...page(() => import("@/features/archives/ArchivesPage")) },
            { path: "/extensions", ...page(() => import("@/features/extensions/ExtensionsPage")) },
            { path: "/categories", ...page(() => import("@/features/categories/CategoriesPage")) },
            { path: "/rules", ...page(() => import("@/features/rules/RulesPage")) },
            { path: "/monitoring", ...page(() => import("@/features/monitoring/MonitoringPage")) },
            { path: "/ai", ...page(() => import("@/features/ai/AiPage")) },
            { path: "/history", ...page(() => import("@/features/history/HistoryPage")) },
            { path: "/recovery", ...page(() => import("@/features/recovery/RecoveryPage")) },
            { path: "/reports", ...page(() => import("@/features/reports/ReportsPage")) },
            { path: "/notifications", ...page(() => import("@/features/notifications/NotificationsPage")) },
            { path: "/settings", ...page(() => import("@/features/settings/SettingsPage")) },
            { path: "/privacy", ...page(() => import("@/features/privacy/PrivacyPage")) },
            { path: "/diagnostics", ...page(() => import("@/features/diagnostics/DiagnosticsPage")) },
            { path: "/about", ...page(() => import("@/features/about/AboutPage")) },
            { path: "*", element: <Navigate to="/" replace /> },
          ],
        },
      ],
    },
  ]);
export type AppRouter = ReturnType<typeof createAppRouter>;
