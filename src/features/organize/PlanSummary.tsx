import { Bot, FolderPlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Stat } from "@/components/ui/Card";
import { useLocations } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";
import { relativeTo } from "@/lib/paths";
import type { Plan } from "@/types/ipc";

export function PlanSummary({ plan }: { plan: Plan }) {
  const { t } = useTranslation();
  const f = useFormat();
  const root = useLocations().data?.find((l) => l.id === plan.locationId)?.path;
  const { summary: s, foldersToCreate: folders } = plan;
  return (
    <section aria-label={t("organize.summary")} className="card shrink-0 px-4 py-3">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-x-4 gap-y-2">
        <Stat label={t("organize.toMove")} value={f.num(s.toMove)} />
        <Stat label={t("common.size")} value={f.bytes(s.bytes)} />
        <Stat label={t("organize.status.protected")} value={f.num(s.protected)} />
        <Stat label={t("organize.flags.lowConfidence")} value={f.num(s.lowConfidence)} />
        <Stat label={t("organize.flags.unknown")} value={f.num(s.unknown)} />
        <Stat label={t("organize.estimate")} value={plan.estimatedMs === null ? "–" : f.duration(plan.estimatedMs)} />
      </div>
      <div className="mt-2 flex flex-wrap items-start gap-x-6 gap-y-1 border-t border-line pt-2 text-sm text-text2">
        <span className="inline-flex items-center gap-1.5">
          <Bot size={13} aria-hidden />
          {plan.aiCandidates || plan.aiRequests
            ? t("organize.aiUsed", { requests: f.num(plan.aiRequests), candidates: f.num(plan.aiCandidates) })
            : t("organize.aiNone")}
        </span>
        {folders.length === 0 ? (
          <span className="inline-flex items-center gap-1.5">
            <FolderPlus size={13} aria-hidden />
            {t("organize.noFolders")}
          </span>
        ) : (
          <details>
            <summary className="rounded-sm hover:text-text">
              {t("organize.folders", { count: folders.length, n: f.num(folders.length) })}
            </summary>
            <ul className="selectable mt-1 max-h-28 overflow-auto font-mono">
              {folders.map((p) => (
                <li key={p}>{relativeTo(p, root)}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}
