import { Folders, Play, Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { LocationPicker } from "@/components/widgets/LocationPicker";
import { useLocations } from "@/hooks/queries";
import { useStartRun } from "@/hooks/useStartRun";
import { useUi } from "@/stores/ui";

export function QuickRunDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const mode = useUi((s) => s.quickMode);
  const query = useLocations();
  const run = useStartRun();
  const [picked, setPicked] = useState<string | null>(null);
  const usable = query.data?.filter((l) => l.enabled && l.status === "ok") ?? [];
  const selected = picked ?? (usable.find((l) => l.favorite) ?? usable[0])?.id ?? null;
  const start = (m: "organize" | "simulate") =>
    selected && run.mutate({ locationId: selected, mode: m }, { onSuccess: onClose });
  const simulate = (
    <Button
      key="s"
      icon={Play}
      variant={mode === "simulate" ? "primary" : "secondary"}
      disabled={!selected}
      busy={run.isPending}
      onClick={() => start("simulate")}
      data-autofocus={mode === "simulate" || undefined}
    >
      {t("organize.simulate")}
    </Button>
  );
  const organize = (
    <Button
      key="o"
      icon={Sparkles}
      variant={mode === "organize" ? "primary" : "secondary"}
      disabled={!selected}
      busy={run.isPending}
      onClick={() => start("organize")}
      data-autofocus={mode === "organize" || undefined}
    >
      {t("organize.now")}
    </Button>
  );
  return (
    <Dialog
      title={t("quick.title")}
      description={t("quick.description")}
      onClose={onClose}
      footer={mode === "simulate" ? [organize, simulate] : [simulate, organize]}
    >
      <QueryView query={query}>
        {(locations) =>
          locations.length === 0 ? (
            <EmptyState
              icon={Folders}
              title={t("locations.empty")}
              body={t("locations.emptyBody")}
              action={
                <Button variant="primary" onClick={() => (onClose(), void navigate("/locations"))}>
                  {t("locations.add")}
                </Button>
              }
            />
          ) : (
            <LocationPicker locations={locations} value={selected} onChange={setPicked} />
          )
        }
      </QueryView>
    </Dialog>
  );
}
