import { Check, FolderPlus, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { QueryView } from "@/components/feedback/states";
import { Button } from "@/components/ui/Button";
import { PathText } from "@/components/ui/PathText";
import { useStandardLocations } from "@/hooks/queries";
import { useAction } from "@/hooks/useAction";
import { NamedIcon } from "@/components/ui/NamedIcon";
import { api } from "@/services/api";
import type { Location, LocationKind } from "@/types/ipc";

export const KIND_ICON: Record<LocationKind, string> = {
  desktop: "monitor",
  downloads: "download",
  documents: "file-text",
  pictures: "image",
  movies: "film",
  custom: "folder",
};

/** The usual macOS folders plus the native folder picker. */
export function StandardLocations({ onAdded }: { onAdded?: (l: Location) => void }) {
  const { t } = useTranslation();
  const query = useStandardLocations();
  const done = (l: Location | null) => {
    void query.refetch();
    if (l) onAdded?.(l);
  };
  const add = useAction(api.addStandardLocation, { onSuccess: done });
  const pick = useAction(() => api.pickLocation(), { onSuccess: done });
  return (
    <QueryView query={query}>
      {(items) => (
        <ul className="divide-y divide-line rounded-md border border-line">
          {items.map((s) => {
            const name = t(`locations.kinds.${s.kind}`);
            return (
              <li key={s.kind} className="flex items-center gap-3 px-3 py-2">
                <NamedIcon name={KIND_ICON[s.kind]} size={17} strokeWidth={1.7} className="text-text2" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{name}</p>
                  <PathText path={s.path} />
                </div>
                {s.added ? (
                  <span className="inline-flex items-center gap-1 text-success-text">
                    <Check size={14} aria-hidden /> {t("locations.isAdded")}
                  </span>
                ) : (
                  <Button
                    icon={Plus}
                    disabled={!s.exists}
                    busy={add.isPending && add.variables === s.kind}
                    onClick={() => add.mutate(s.kind)}
                    aria-label={t("locations.addNamed", { name })}
                  >
                    {t("common.add")}
                  </Button>
                )}
              </li>
            );
          })}
          <li className="flex items-center gap-3 px-3 py-2">
            <FolderPlus size={17} strokeWidth={1.7} className="text-text2" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{t("locations.other")}</p>
              <p className="text-sm text-text2">{t("locations.otherHint")}</p>
            </div>
            <Button busy={pick.isPending} onClick={() => pick.mutate()}>
              {t("locations.pick")}
            </Button>
          </li>
        </ul>
      )}
    </QueryView>
  );
}
