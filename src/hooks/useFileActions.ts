import { Ban, Eye, FolderSearch, ExternalLink, PanelRight, Play, Workflow } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { MenuItem } from "@/components/ui/Menu";
import { ruleFromFile } from "@/lib/ruleDefaults";
import { api } from "@/services/api";
import { confirm } from "@/stores/confirm";
import { useUi } from "@/stores/ui";
import { useAction } from "./useAction";
import { useStartRun } from "./useStartRun";

export interface FileRef {
  path: string;
  name: string;
  locationId?: string | null;
}

/** Every action a file row offers. All of them are real backend calls or navigation. */
export function useFileActions() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setPreview = useUi((s) => s.setPreview);
  const open = useAction(api.openFile);
  const reveal = useAction(api.revealFile);
  const quickLook = useAction(api.quickLook);
  const exclude = useAction(api.excludeFile, { success: t("files.excluded") });
  const run = useStartRun();

  const askExclude = async (file: FileRef) => {
    const ok = await confirm({
      title: t("files.excludeTitle", { name: file.name }),
      body: t("files.excludeBody"),
      confirmLabel: t("files.exclude"),
    });
    if (ok) exclude.mutate(file.path);
  };

  const menu = (file: FileRef): MenuItem[] => [
    { label: t("common.preview"), icon: PanelRight, onSelect: () => setPreview(file.path) },
    { label: t("common.quickLook"), icon: Eye, onSelect: () => quickLook.mutate(file.path) },
    { label: t("common.open"), icon: ExternalLink, onSelect: () => open.mutate(file.path) },
    { label: t("common.reveal"), icon: FolderSearch, onSelect: () => reveal.mutate(file.path) },
    {
      label: t("files.createRule"),
      icon: Workflow,
      separated: true,
      onSelect: () => void navigate("/rules", { state: { prefill: ruleFromFile(file) } }),
    },
    ...(file.locationId
      ? [
          {
            label: t("files.simulateLocation"),
            icon: Play,
            onSelect: () => run.mutate({ locationId: file.locationId!, mode: "simulate" }),
          },
        ]
      : []),
    { label: t("files.exclude"), icon: Ban, separated: true, onSelect: () => void askExclude(file) },
  ];

  return {
    open: (path: string) => open.mutate(path),
    reveal: (path: string) => reveal.mutate(path),
    quickLook: (path: string) => quickLook.mutate(path),
    preview: setPreview,
    menu,
  };
}
