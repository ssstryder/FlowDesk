import { File, Folder, FolderInput } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PathText } from "@/components/ui/PathText";
import { useAction } from "@/hooks/useAction";
import { useStartRun } from "@/hooks/useStartRun";
import { ruleFromFile } from "@/lib/ruleDefaults";
import { api } from "@/services/api";
import { useUi } from "@/stores/ui";
import type { DroppedItem, DropEvent } from "@/types/ipc";

/** Overlay while dragging over the window, then a sheet with choices. Nothing is ever moved by a drop. */
export function DropZone() {
  const { t } = useTranslation();
  const { dropHover, drop, setDrop } = useUi();
  return (
    <>
      {dropHover && (
        <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
          <div className="glass-pop flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-accent px-12 py-10 shadow-pop">
            <FolderInput size={34} strokeWidth={1.4} className="text-accent-text" aria-hidden />
            <p className="text-lg font-semibold">{t("drop.title")}</p>
            <p className="text-text2">{t("drop.hint")}</p>
          </div>
        </div>
      )}
      {drop && <DropSheet drop={drop} onClose={() => setDrop(null)} />}
    </>
  );
}

function DropSheet({ drop, onClose }: { drop: DropEvent; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog title={t("drop.sheetTitle")} description={t("drop.sheetHint")} onClose={onClose}>
      <ul className="divide-y divide-line">
        {drop.items.map((item) => (
          <DropRow key={item.index} item={item} token={drop.token} onDone={onClose} />
        ))}
      </ul>
    </Dialog>
  );
}

function DropRow({ item, token, onDone }: { item: DroppedItem; token: string; onDone: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const run = useStartRun();
  const setPreview = useUi((s) => s.setPreview);
  const add = useAction(() => api.addDroppedLocation(token, item.index), {
    success: (l) => t("locations.added", { name: l.name }),
    onSuccess: (l) => {
      onDone();
      void navigate("/locations", { state: { edit: l.id } });
    },
  });
  const Icon = item.isDir ? Folder : File;
  return (
    <li className="space-y-2 py-3">
      <div className="flex items-center gap-2.5">
        <Icon size={17} className="text-text2" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{item.name}</p>
          <PathText path={item.path} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-7">
        {item.isDir && (
          <Button variant="primary" busy={add.isPending} onClick={() => add.mutate()}>
            {t("drop.addLocation")}
          </Button>
        )}
        {!item.isDir && item.insideLocationId && (
          <>
            <Button
              onClick={() => (
                onDone(),
                void navigate("/rules", {
                  state: { prefill: ruleFromFile({ name: item.name, locationId: item.insideLocationId }) },
                })
              )}
            >
              {t("drop.createRule")}
            </Button>
            <Button onClick={() => (onDone(), run.mutate({ locationId: item.insideLocationId!, mode: "simulate" }))}>
              {t("drop.simulate")}
            </Button>
            <Button onClick={() => (onDone(), setPreview(item.path))}>{t("common.preview")}</Button>
          </>
        )}
        {!item.isDir && !item.insideLocationId && <p className="text-text2">{t("drop.outside")}</p>}
      </div>
    </li>
  );
}
