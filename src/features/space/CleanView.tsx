import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Notice } from "@/components/feedback/Notice";
import { EmptyState } from "@/components/feedback/states";
import { Badge, type Tone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useFormat } from "@/hooks/useFormat";
import type { SpaceSuggestion } from "@/types/ipc";
import { SpaceList } from "./SpaceList";
import type { SpaceSelection } from "./useSpaceSelection";

const TONE: Record<SpaceSuggestion["level"], Tone> = { safe: "success", rebuild: "info", review: "warning" };

export function CleanView({ suggestions, selection }: { suggestions: SpaceSuggestion[]; selection: SpaceSelection }) {
  const { t } = useTranslation();
  const f = useFormat();
  if (suggestions.length === 0)
    return (
      <Card>
        <EmptyState icon={Sparkles} title={t("space.cleanEmpty")} body={t("space.cleanEmptyBody")} />
      </Card>
    );
  return (
    <>
      <Notice>{t("space.cleanNote")}</Notice>
      {suggestions.map((s) => (
        <Card
          key={s.kind}
          flush
          title={
            <span className="inline-flex items-center gap-2">
              {t(`space.kinds.${s.kind}`)}
              {s.kind !== "trash" && <Badge tone={TONE[s.level]}>{t(`space.levels.${s.level}`)}</Badge>}
            </span>
          }
          description={t(`space.hints.${s.kind}`)}
          actions={
            <>
              <span className="text-md font-semibold tabular-nums">{f.bytes(s.size)}</span>
              {s.kind !== "trash" && (
                <Button size="sm" onClick={() => selection.toggle(s.items)}>
                  {t("space.selectAll")}
                </Button>
              )}
            </>
          }
        >
          <div className="max-h-72 overflow-auto border-t border-line">
            <SpaceList items={s.items} selection={selection} total={s.size} showPath />
          </div>
        </Card>
      ))}
    </>
  );
}
