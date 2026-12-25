import { useTranslation } from "react-i18next";
import { useFormat } from "@/hooks/useFormat";
import type { VolumeInfo } from "@/types/ipc";

export function VolumeBar({ volume: v, indexed }: { volume: VolumeInfo; indexed?: number }) {
  const { t } = useTranslation();
  const f = useFormat();
  const used = Math.max(0, v.total - v.available);
  const mine = indexed === undefined ? 0 : Math.min(indexed, used);
  const pct = (n: number) => `${v.total ? (n / v.total) * 100 : 0}%`;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate font-medium">
          {v.mountPoint === "/" ? t("storage.mainVolume") : v.mountPoint.replace("/Volumes/", "")}
        </span>
        <span className="text-sm text-text2 tabular-nums">
          {t("storage.available", { free: f.bytes(v.available), total: f.bytes(v.total) })}
        </span>
      </div>
      <div
        className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-active"
        role="img"
        aria-label={t("storage.usedOf", { used: f.bytes(used), total: f.bytes(v.total) })}
      >
        {mine > 0 && <span className="h-full bg-accent" style={{ width: pct(mine) }} />}
        <span className="h-full bg-text3/70" style={{ width: pct(used - mine) }} />
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-4 text-sm text-text2">
        {mine > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-accent" />
            {t("storage.inLocations", { size: f.bytes(indexed ?? 0) })}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-[2px] bg-text3/70" />
          {t(mine > 0 ? "storage.otherUsed" : "storage.used", { size: f.bytes(used - mine) })}
        </span>
      </div>
    </div>
  );
}
