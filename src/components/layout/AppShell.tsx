import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { DropZone } from "@/components/dialogs/DropZone";
import { QuickRunDialog } from "@/components/dialogs/QuickRunDialog";
import { ShortcutsDialog } from "@/components/dialogs/ShortcutsDialog";
import { CommandPalette } from "@/components/dialogs/CommandPalette";
import { PreviewPanel } from "@/components/widgets/PreviewPanel";
import { useBoot } from "@/hooks/useSettings";
import { useShortcuts } from "@/hooks/useShortcuts";
import { useUi } from "@/stores/ui";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

export function AppShell() {
  const { settings } = useBoot();
  if (!settings.general.onboardingDone) return <Navigate to="/onboarding" replace />;
  return <Shell sidebar={settings.appearance.sidebar} />;
}

function Shell({ sidebar }: { sidebar: "expanded" | "icons" | "hidden" }) {
  const { overlay, preview, open, setPreview } = useUi();
  const { pathname } = useLocation();
  useShortcuts();
  useEffect(() => setPreview(null), [pathname, setPreview]);
  const close = () => open(null);
  return (
    <div className="flex h-full">
      {sidebar !== "hidden" && <Sidebar mode={sidebar} />}
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <div className="app-content flex min-h-0 flex-1">
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
          {preview && <PreviewPanel key={preview} path={preview} onClose={() => setPreview(null)} />}
        </div>
      </div>
      {overlay === "palette" && <CommandPalette onClose={close} />}
      {overlay === "shortcuts" && <ShortcutsDialog onClose={close} />}
      {overlay === "quick" && <QuickRunDialog onClose={close} />}
      <DropZone />
    </div>
  );
}
