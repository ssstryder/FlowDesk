import { Gauge } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StackedBars } from "@/components/charts/StackedBars";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { useAiUsage } from "@/hooks/queries";
import { useFormat } from "@/hooks/useFormat";

/** Requests counted by FlowDesk itself, not Google's quota. */
export function UsageChart({ days, className, onSetup }: { days: number; className?: string; onSetup?: () => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const query = useAiUsage(days);
  return (
    <QueryView query={query} compact>
      {(usage) =>
        usage.some((u) => u.requests > 0) ? (
          <StackedBars
            className={className}
            label={t("ai.usageTitle")}
            data={usage.map((u) => ({ day: u.day, ok: Math.max(0, u.requests - u.failures), failures: u.failures }))}
            xKey="day"
            formatX={f.day}
            series={[
              { key: "ok", label: t("ai.requests"), color: "var(--cat-2)" },
              { key: "failures", label: t("ai.failures"), color: "var(--c-error)" },
            ]}
          />
        ) : (
          <EmptyState
            compact
            icon={Gauge}
            title={t("ai.noUsage")}
            body={t("ai.noUsageBody")}
            action={
              onSetup && (
                <Button size="sm" onClick={onSetup}>
                  {t("ai.setup")}
                </Button>
              )
            }
          />
        )
      }
    </QueryView>
  );
}
