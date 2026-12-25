import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { useAction } from "@/hooks/useAction";
import { api } from "@/services/api";
import { isActive, useTasks } from "@/stores/tasks";

/** Re-reads the added locations so the analysis pages are up to date. */
export function IndexButton({ primary }: { primary?: boolean }) {
  const { t } = useTranslation();
  const running = useTasks((s) =>
    Object.values(s.tasks).some((x) => (x.kind === "index" || x.kind === "storage") && isActive(x)),
  );
  const index = useAction(() => api.indexLocations());
  return (
    <Button
      icon={RefreshCw}
      variant={primary ? "primary" : "secondary"}
      busy={index.isPending || running}
      onClick={() => index.mutate()}
    >
      {t(running ? "files.indexing" : "files.index")}
    </Button>
  );
}
