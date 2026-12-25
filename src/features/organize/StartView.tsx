import { FolderPlus, Play, RefreshCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LocationPicker } from "@/components/widgets/LocationPicker";
import { useLocations } from "@/hooks/queries";
import { useStartRun, type RunMode } from "@/hooks/useStartRun";
import { confirm } from "@/stores/confirm";

export function StartView({ initial, missing }: { initial: string | null; missing: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const query = useLocations();
  const run = useStartRun();
  const [picked, setPicked] = useState<string | null>(initial);
  return (
    <QueryView query={query}>
      {(locations) => {
        const usable = locations.filter((l) => l.enabled && l.status === "ok");
        const selected = usable.find((l) => l.id === picked) ?? usable.find((l) => l.favorite) ?? usable[0];
        const start = (mode: RunMode) => selected && run.mutate({ locationId: selected.id, mode });
        const reanalyze = async () => {
          if (
            selected &&
            (await confirm({
              title: t("organize.reanalyzeTitle", { name: selected.name }),
              body: t("organize.reanalyzeBody"),
              confirmLabel: t("organize.reanalyze"),
            }))
          )
            start("reanalyze");
        };
        if (locations.length === 0)
          return (
            <Card>
              <EmptyState
                icon={FolderPlus}
                title={t("locations.empty")}
                body={t("locations.emptyBody")}
                action={
                  <Button variant="primary" onClick={() => void navigate("/locations")}>
                    {t("locations.add")}
                  </Button>
                }
              />
            </Card>
          );
        return (
          <>
            {missing && <Notice>{t("organize.taskGone")}</Notice>}
            <Card title={t("organize.chooseLocation")}>
              <LocationPicker locations={locations} value={selected?.id ?? null} onChange={setPicked} />
            </Card>
            <div className="grid gap-3 min-[760px]:grid-cols-2">
              <Choice icon={Play} title={t("organize.simulate")} body={t("organize.simulateBody")}>
                <Button
                  size="lg"
                  variant="primary"
                  icon={Play}
                  disabled={!selected}
                  busy={run.isPending}
                  onClick={() => start("simulate")}
                >
                  {t("organize.simulate")}
                </Button>
              </Choice>
              <Choice icon={Sparkles} title={t("organize.now")} body={t("organize.nowBody")}>
                <Button
                  size="lg"
                  icon={Sparkles}
                  disabled={!selected}
                  busy={run.isPending}
                  onClick={() => start("organize")}
                >
                  {t("organize.now")}
                </Button>
              </Choice>
            </div>
            <Card
              title={t("organize.reanalyze")}
              description={t("organize.reanalyzeHint")}
              actions={
                <Button icon={RefreshCcw} disabled={!selected || run.isPending} onClick={() => void reanalyze()}>
                  {t("organize.reanalyzeAction")}
                </Button>
              }
            />
          </>
        );
      }}
    </QueryView>
  );
}

const Choice = ({
  icon: Icon,
  title,
  body,
  children,
}: {
  icon: typeof Play;
  title: string;
  body: string;
  children: React.ReactNode;
}) => (
  <section className="card flex flex-col gap-1 p-4">
    <h2 className="flex items-center gap-2 text-md font-semibold">
      <Icon size={16} className="text-accent-text" aria-hidden />
      {title}
    </h2>
    <p className="mb-3 flex-1 text-text2">{body}</p>
    <div>{children}</div>
  </section>
);
