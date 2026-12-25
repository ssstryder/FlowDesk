import { ChevronRight, Folder } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, QueryView } from "@/components/feedback/states";
import { Card } from "@/components/ui/Card";
import { useSpaceLevel } from "@/hooks/queries";
import { SpaceList } from "./SpaceList";
import { SpaceMap } from "./SpaceMap";
import type { SpaceSelection } from "./useSpaceSelection";

export function MapView({ scanId, selection }: { scanId: string; selection: SpaceSelection }) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState(0);
  const query = useSpaceLevel(scanId, current);
  return (
    <Card>
      <QueryView query={query}>
        {(level) => (
          <>
            <nav aria-label={t("space.path")} className="mb-2 flex flex-wrap items-center gap-0.5 text-text2">
              {level.crumbs.map((c, i) => (
                <span key={c.id} className="inline-flex items-center gap-0.5">
                  {i > 0 && <ChevronRight size={12} aria-hidden />}
                  <button
                    type="button"
                    disabled={i === level.crumbs.length - 1}
                    aria-current={i === level.crumbs.length - 1 ? "location" : undefined}
                    onClick={() => setCurrent(c.id)}
                    className="max-w-48 truncate rounded-sm px-1 py-0.5 hover:bg-hover hover:text-text disabled:font-medium disabled:text-text"
                  >
                    {c.name}
                  </button>
                </span>
              ))}
            </nav>
            {level.items.length === 0 ? (
              <EmptyState compact icon={Folder} title={t("space.emptyFolder")} />
            ) : (
              <div className="grid gap-4 min-[1080px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <SpaceMap tiles={level.map} root={level.id} onOpen={setCurrent} />
                <div className="h-[27.5rem] overflow-auto rounded-md border border-line">
                  <SpaceList items={level.items} selection={selection} total={level.size} onOpen={setCurrent} />
                </div>
              </div>
            )}
          </>
        )}
      </QueryView>
    </Card>
  );
}
