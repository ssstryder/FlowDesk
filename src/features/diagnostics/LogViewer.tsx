import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { QueryView } from "@/components/feedback/states";
import { toneText, type Tone } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Fields";
import { useFormat } from "@/hooks/useFormat";
import { cn } from "@/lib/cn";
import { LOG_LEVELS } from "@/lib/logLevels";
import { api } from "@/services/api";

const TONE: Record<string, Tone> = { error: "error", warn: "warning", info: "info" };

export function LogViewer() {
  const { t } = useTranslation();
  const f = useFormat();
  const [level, setLevel] = useState<(typeof LOG_LEVELS)[number]>("info");
  const query = useQuery({ queryKey: ["logs", level], queryFn: () => api.logs(level, 300) });
  return (
    <Card
      title={t("settings.advanced.logs")}
      description={t("diagnostics.logsHint")}
      actions={
        <Select
          value={level}
          onChange={setLevel}
          label={t("diagnostics.minLevel")}
          options={LOG_LEVELS.map((v) => ({ value: v, label: t(`logLevels.${v}`) }))}
        />
      }
    >
      <QueryView query={query} compact>
        {(lines) =>
          lines.length === 0 ? (
            <p className="text-text2">{t("diagnostics.noLogs")}</p>
          ) : (
            <ul
              className="selectable max-h-80 overflow-auto rounded-md border border-line bg-inset p-2 font-mono text-xs"
              aria-label={t("settings.advanced.logs")}
              tabIndex={0}
            >
              {lines.map((l, i) => (
                <li key={`${l.timestamp}-${i}`} className="flex gap-3 py-0.5">
                  <span className="shrink-0 text-text3">{f.dateTime(l.timestamp)}</span>
                  <span className={cn("w-11 shrink-0 uppercase", toneText[TONE[l.level.toLowerCase()] ?? "neutral"])}>
                    {l.level}
                  </span>
                  <span className="min-w-0 break-words">{l.message}</span>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </Card>
  );
}
