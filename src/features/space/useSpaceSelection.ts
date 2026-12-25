import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAction } from "@/hooks/useAction";
import { useFormat } from "@/hooks/useFormat";
import { errorText } from "@/lib/errors";
import { api } from "@/services/api";
import { toast } from "@/stores/toast";
import type { SpaceItem } from "@/types/ipc";

const inside = (path: string, dir: string) => path.startsWith(`${dir}/`);

/** What the user picked, shared by every tab. Nothing moves before the native confirmation. */
export function useSpaceSelection(scanId: string) {
  const { t } = useTranslation();
  const f = useFormat();
  const [picked, setPicked] = useState<ReadonlyMap<number, SpaceItem>>(new Map());
  const revealAction = useAction((id: number) => api.spaceReveal(scanId, id));
  const trash = useAction(() => api.spaceTrash(scanId, [...picked.keys()]), {
    success: (r) => (r && r.moved > 0 ? t("space.trashed", { size: f.bytes(r.size) }) : null),
    onSuccess: (r) => {
      if (!r) return;
      setPicked(new Map());
      const [first] = r.failed;
      if (first)
        toast(
          "error",
          t("space.failed", { count: r.failed.length, n: f.num(r.failed.length), reason: errorText(t, first.error) }),
        );
    },
  });
  /** Adds the items, or removes them when all are already picked. A folder replaces whatever was picked inside it. */
  const toggle = (items: SpaceItem[]) => {
    const free = items.filter((x) => x.blocked === null);
    const next = new Map(picked);
    if (free.every((x) => next.has(x.id))) for (const x of free) next.delete(x.id);
    else
      for (const x of free) {
        for (const [id, other] of next) if (inside(other.path, x.path) || inside(x.path, other.path)) next.delete(id);
        next.set(x.id, x);
      }
    setPicked(next);
  };
  return {
    has: (id: number) => picked.has(id),
    toggle,
    clear: () => setPicked(new Map()),
    count: picked.size,
    size: [...picked.values()].reduce((n, x) => n + x.size, 0),
    reveal: (id: number) => revealAction.mutate(id),
    trash,
  };
}
export type SpaceSelection = ReturnType<typeof useSpaceSelection>;
