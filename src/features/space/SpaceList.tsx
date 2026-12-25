import { Box, File, Folder, FolderSearch } from "lucide-react";
import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/Button";
import { PathText } from "@/components/ui/PathText";
import { useFormat } from "@/hooks/useFormat";
import type { SpaceItem } from "@/types/ipc";
import type { SpaceSelection } from "./useSpaceSelection";

interface Props {
  items: SpaceItem[];
  selection: SpaceSelection;
  /** Size that fills the whole bar. */
  total: number;
  showPath?: boolean;
  onOpen?: (id: number) => void;
}
export function SpaceList({ items, selection, total, showPath, onOpen }: Props) {
  const { t } = useTranslation();
  const f = useFormat();
  return (
    <ul className="divide-y divide-line">
      {items.map((x) => {
        const name = x.kind === "rest" ? t("space.rest") : x.name;
        const share = total ? x.size / total : 0;
        const Icon = x.kind === "folder" ? Folder : x.kind === "rest" ? Box : File;
        const text = (
          <>
            <span className="block truncate">{name}</span>
            {showPath && <PathText path={x.path} className="pointer-events-none" />}
          </>
        );
        return (
          <li key={x.id} className="relative flex min-h-8 items-center gap-2 px-2.5 py-1">
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 bg-accent/10"
              style={{ width: `${Math.min(share, 1) * 100}%` }}
            />
            <input
              type="checkbox"
              className="relative size-[14px] shrink-0 accent-[var(--c-accent)] disabled:opacity-35"
              checked={selection.has(x.id)}
              disabled={x.blocked !== null}
              title={x.blocked ? t(`space.blocked.${x.blocked}`) : undefined}
              aria-label={t("space.select", { name })}
              onChange={() => selection.toggle([x])}
            />
            <Icon
              size={14}
              className={`relative shrink-0 ${x.kind === "folder" ? "text-accent-text" : "text-text3"}`}
              aria-hidden
            />
            {x.kind === "folder" && onOpen ? (
              <button
                type="button"
                onClick={() => onOpen(x.id)}
                className="relative min-w-0 flex-1 rounded-sm text-left hover:underline"
              >
                {text}
              </button>
            ) : (
              <span className="relative min-w-0 flex-1">{text}</span>
            )}
            {!showPath && (
              <span
                className="relative w-12 text-right text-sm text-text2 tabular-nums"
                title={t("space.share", { value: f.percent(share) })}
              >
                {f.percent(share)}
              </span>
            )}
            <span className="relative w-18 text-right tabular-nums">{f.bytes(x.size)}</span>
            <IconButton
              icon={FolderSearch}
              size={13}
              className="relative"
              label={t("space.reveal")}
              onClick={() => selection.reveal(x.id)}
            />
          </li>
        );
      })}
    </ul>
  );
}
