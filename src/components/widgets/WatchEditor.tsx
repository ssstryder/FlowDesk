import { useTranslation } from "react-i18next";
import { Row } from "@/components/ui/Card";
import { NumberInput, Select, Switch } from "@/components/ui/Fields";
import { TagInput } from "@/components/ui/TagInput";
import { useFormat } from "@/hooks/useFormat";
import { cn } from "@/lib/cn";
import type { WatchSettings } from "@/types/ipc";
import { WATCH_MODES, watchProblem, withMode } from "./watchMode";

const time = (raw: string) => {
  const m = raw.trim().match(/^(\d{1,2})[:.h]?(\d{2})$/);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${m[1]!.padStart(2, "0")}:${m[2]}` : "";
};

export function WatchEditor({ value: w, onChange }: { value: WatchSettings; onChange: (w: WatchSettings) => void }) {
  const { t } = useTranslation();
  const f = useFormat();
  const set = (patch: Partial<WatchSettings>) => onChange({ ...w, ...patch });
  const problem = watchProblem(w);
  const scheduled = w.mode === "daily" || w.mode === "custom";
  const automatic = w.mode !== "off" && w.mode !== "manual";
  return (
    <div>
      <Row label={t("watch.mode")} hint={t(`watch.hints.${w.mode}`)}>
        <Select
          value={w.mode}
          onChange={(mode) => onChange(withMode(w, mode))}
          label={t("watch.mode")}
          options={WATCH_MODES.map((m) => ({ value: m, label: t(`watch.modes.${m}`) }))}
        />
      </Row>
      {w.mode === "interval" && (
        <Row label={t("watch.interval")}>
          <NumberInput
            value={w.intervalMinutes}
            min={1}
            max={10080}
            label={t("watch.interval")}
            unit={t("watch.minutes")}
            onChange={(intervalMinutes) => set({ intervalMinutes })}
          />
        </Row>
      )}
      {scheduled && (
        <Row label={t("watch.times")} hint={t("watch.timesHint")}>
          <TagInput
            values={w.times}
            label={t("watch.times")}
            placeholder="18:00"
            normalize={time}
            invalid={t("watch.invalidTime")}
            onChange={(times) => set({ times: [...times].sort() })}
          />
        </Row>
      )}
      {w.mode === "custom" && (
        <Row label={t("watch.weekdays")}>
          <div role="group" aria-label={t("watch.weekdays")} className="flex gap-1">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => {
              const on = w.weekdays.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ weekdays: on ? w.weekdays.filter((x) => x !== d) : [...w.weekdays, d].sort() })}
                  className={cn(
                    "h-7 min-w-10 rounded-sm border px-1.5 text-sm",
                    on
                      ? "border-accent/60 bg-accent/15 font-medium text-accent-text"
                      : "border-line-strong text-text2 hover:bg-hover",
                  )}
                >
                  {f.weekday(d)}
                </button>
              );
            })}
          </div>
        </Row>
      )}
      {problem && (
        <p role="alert" className="py-2 text-warning-text">
          {t(`watch.${problem}`)}
        </p>
      )}
      {automatic && (
        <>
          <Row label={t("watch.stability")} hint={t("watch.stabilityHint")}>
            <NumberInput
              value={w.stabilitySecs}
              min={2}
              max={3600}
              label={t("watch.stability")}
              unit={t("watch.seconds")}
              onChange={(stabilitySecs) => set({ stabilitySecs })}
            />
          </Row>
          <Row label={t("watch.maxFiles")} hint={t("watch.maxFilesHint")}>
            <NumberInput
              value={w.maxFilesPerRun}
              min={1}
              max={100000}
              label={t("watch.maxFiles")}
              onChange={(maxFilesPerRun) => set({ maxFilesPerRun })}
            />
          </Row>
          <Row label={t("watch.battery")}>
            <Switch
              checked={w.pauseOnBattery}
              label={t("watch.battery")}
              onChange={(pauseOnBattery) => set({ pauseOnBattery })}
            />
          </Row>
        </>
      )}
    </div>
  );
}
